import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { execSync } from 'node:child_process';

const PROJECT_ROOT = process.cwd();
const SCRATCH_DIR = 'C:\\Users\\Lucas\\.gemini\\antigravity\\brain\\6d249827-7027-4683-bf68-fd175b7939c8\\scratch\\gtfs_work';
const ZIP_PATH = path.join(SCRATCH_DIR, 'tfnsw_complete_gtfs.zip');
const EXTRACT_DIR = path.join(SCRATCH_DIR, 'extracted');

const envPath = path.resolve(PROJECT_ROOT, '.env');
const envText = fs.readFileSync(envPath, 'utf8');
const keyMatch = envText.match(/^TFNSW_API_KEY=(.+)$/m);
const API_KEY = keyMatch ? keyMatch[1].trim() : '';
if (!API_KEY) {
  console.error('Missing TFNSW_API_KEY in .env');
  process.exit(1);
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function getRouteGroup(num) {
  const clean = num.trim().toUpperCase();
  const m = clean.match(/^(\d+)/);
  if (m) {
    const n = parseInt(m[1], 10);
    if (n < 100) return '000';
    if (n < 1000) return `${Math.floor(n / 100)}00`;
    // 4-digit school/regional bus numbers e.g. 2001 -> 2000 or first digit
    return `${Math.floor(n / 1000)}000`;
  }
  const letter = clean[0];
  if (letter && /[A-Z]/.test(letter)) {
    return `${letter}00`;
  }
  return 'OTHER';
}

function naturalRouteSort(a, b) {
  const na = a.number.match(/^(\d+)(.*)$/);
  const nb = b.number.match(/^(\d+)(.*)$/);
  if (na && nb) {
    const diff = parseInt(na[1], 10) - parseInt(nb[1], 10);
    if (diff !== 0) return diff;
    const sDiff = na[2].localeCompare(nb[2]);
    if (sDiff !== 0) return sDiff;
  } else if (na) {
    return -1;
  } else if (nb) {
    return 1;
  }
  const numDiff = a.number.localeCompare(b.number);
  if (numDiff !== 0) return numDiff;
  return a.description.localeCompare(b.description);
}

async function downloadAndExtract() {
  fs.mkdirSync(SCRATCH_DIR, { recursive: true });

  if (!fs.existsSync(ZIP_PATH) || fs.statSync(ZIP_PATH).size < 500000) {
    console.log('Downloading official TfNSW GTFS buses zip via curl...');
    execSync(
      `curl.exe -L --retry 3 --retry-delay 2 --fail -H "Authorization: apikey ${API_KEY}" -o "${ZIP_PATH}" "https://api.transport.nsw.gov.au/v1/gtfs/schedule/buses"`,
      { stdio: 'inherit' }
    );
    const sz = fs.statSync(ZIP_PATH).size;
    console.log(`Downloaded ${(sz / (1024 * 1024)).toFixed(1)} MB to ${ZIP_PATH}`);
  } else {
    console.log('Using cached GTFS zip:', ZIP_PATH);
  }

  if (!fs.existsSync(path.join(EXTRACT_DIR, 'routes.txt'))) {
    console.log('Extracting GTFS zip...');
    fs.mkdirSync(EXTRACT_DIR, { recursive: true });
    execSync(
      `powershell -NoProfile -Command "Expand-Archive -Path '${ZIP_PATH}' -DestinationPath '${EXTRACT_DIR}' -Force"`,
      { stdio: 'inherit' }
    );
  }
}

async function main() {
  await downloadAndExtract();

  // 1. Parse routes.txt
  console.log('Parsing routes.txt...');
  const routesById = new Map();
  const routeTypeCounts = {};
  {
    const rl = readline.createInterface({
      input: fs.createReadStream(path.join(EXTRACT_DIR, 'routes.txt'), 'utf8'),
      crlfDelay: Infinity,
    });
    let headers = null;
    for await (const line of rl) {
      if (!line.trim()) continue;
      const cols = parseCsvLine(line);
      if (!headers) {
        headers = cols.map((h) => h.replace(/^\uFEFF/, '').trim());
        continue;
      }
      const row = {};
      headers.forEach((h, i) => (row[h] = (cols[i] || '').trim()));
      const rtype = row.route_type || '';
      routeTypeCounts[rtype] = (routeTypeCounts[rtype] || 0) + 1;

      // TfNSW GTFS route_type: 700 = Bus, 712 = School Bus, 714 = Rail Bus / Bus, 3 = Bus
      if (rtype === '700' || rtype === '712' || rtype === '714' || rtype === '3') {
        const shortName = row.route_short_name || '';
        if (!shortName) continue;
        const isSchool = rtype === '712' || /^S\d+/i.test(shortName) && (row.route_desc || '').toLowerCase().includes('school');
        routesById.set(row.route_id, {
          routeId: row.route_id,
          number: shortName,
          longName: row.route_long_name || row.route_desc || shortName,
          desc: row.route_desc || '',
          isSchool,
          routeType: rtype,
        });
      }
    }
  }
  console.log('Route types in GTFS:', routeTypeCounts);
  console.log('Total bus + school bus route_ids:', routesById.size);

  // 2. Parse trips.txt -> map trip_id to (route_id, direction_id, headsign)
  console.log('Parsing trips.txt...');
  const tripInfo = new Map(); // trip_id -> { routeId, directionId, headsign }
  {
    const rl = readline.createInterface({
      input: fs.createReadStream(path.join(EXTRACT_DIR, 'trips.txt'), 'utf8'),
      crlfDelay: Infinity,
    });
    let headers = null;
    let iRoute = -1, iTrip = -1, iDir = -1, iHead = -1;
    for await (const line of rl) {
      if (!line.trim()) continue;
      const cols = parseCsvLine(line);
      if (!headers) {
        headers = cols.map((h) => h.replace(/^\uFEFF/, '').trim());
        iRoute = headers.indexOf('route_id');
        iTrip = headers.indexOf('trip_id');
        iDir = headers.indexOf('direction_id');
        iHead = headers.indexOf('trip_headsign');
        continue;
      }
      const routeId = cols[iRoute];
      if (!routesById.has(routeId)) continue;
      const tripId = cols[iTrip];
      tripInfo.set(tripId, {
        routeId,
        directionId: cols[iDir] || '0',
        headsign: cols[iHead] || '',
      });
    }
  }
  console.log('Matched bus/school trips:', tripInfo.size);

  // 3. Stream stop_times.txt -> find longest trip per (routeKey = isSchool|number|directionId)
  // To stay super fast and low-memory, collect stops for the current trip_id (stop_times.txt is grouped by trip_id)
  console.log('Streaming stop_times.txt...');
  const bestPatternByKey = new Map(); // routeKey -> { route, directionId, headsign, stopIds: string[] }

  function commitTrip(tId, stopsList) {
    if (!tId || stopsList.length < 2) return;
    const info = tripInfo.get(tId);
    if (!info) return;
    const route = routesById.get(info.routeId);
    if (!route) return;
    const key = `${route.isSchool ? 'S' : 'B'}_${route.number}_${info.directionId}`;
    const existing = bestPatternByKey.get(key);
    if (!existing || stopsList.length > existing.stopIds.length) {
      bestPatternByKey.set(key, {
        key,
        route,
        directionId: info.directionId,
        headsign: info.headsign,
        stopIds: stopsList,
      });
    }
  }

  {
    const rl = readline.createInterface({
      input: fs.createReadStream(path.join(EXTRACT_DIR, 'stop_times.txt'), 'utf8'),
      crlfDelay: Infinity,
    });
    let headers = null;
    let iTrip = -1, iStop = -1;
    let curTripId = '';
    let curStops = [];
    let lineCount = 0;

    for await (const line of rl) {
      if (!line) continue;
      if (!headers) {
        headers = parseCsvLine(line).map((h) => h.replace(/^\uFEFF/, '').trim());
        iTrip = headers.indexOf('trip_id');
        iStop = headers.indexOf('stop_id');
        continue;
      }
      lineCount++;
      // Fast split for simple CSV lines (no quotes in trip_id/stop_id)
      const cols = line.includes('"') ? parseCsvLine(line) : line.split(',');
      const tId = cols[iTrip];
      if (tId !== curTripId) {
        if (curTripId) commitTrip(curTripId, curStops);
        curTripId = tId;
        curStops = tripInfo.has(tId) ? [cols[iStop]] : [];
      } else if (curStops.length > 0) {
        curStops.push(cols[iStop]);
      }
      if (lineCount % 2000000 === 0) {
        console.log(`  processed ${(lineCount / 1000000).toFixed(1)}M stop_times rows...`);
      }
    }
    if (curTripId) commitTrip(curTripId, curStops);
  }
  console.log('Unique (route, direction) patterns extracted:', bestPatternByKey.size);

  // 4. Collect needed stop_ids and parse stops.txt
  const neededStopIds = new Set();
  for (const pat of bestPatternByKey.values()) {
    for (const sid of pat.stopIds) neededStopIds.add(sid);
  }
  console.log('Resolving', neededStopIds.size, 'unique stops from stops.txt...');

  const stopsById = new Map();
  {
    const rl = readline.createInterface({
      input: fs.createReadStream(path.join(EXTRACT_DIR, 'stops.txt'), 'utf8'),
      crlfDelay: Infinity,
    });
    let headers = null;
    let iId = -1, iName = -1, iLat = -1, iLng = -1;
    for await (const line of rl) {
      if (!line.trim()) continue;
      const cols = parseCsvLine(line);
      if (!headers) {
        headers = cols.map((h) => h.replace(/^\uFEFF/, '').trim());
        iId = headers.indexOf('stop_id');
        iName = headers.indexOf('stop_name');
        iLat = headers.indexOf('stop_lat');
        iLng = headers.indexOf('stop_lon');
        continue;
      }
      const sid = cols[iId];
      if (!neededStopIds.has(sid)) continue;
      stopsById.set(sid, [
        sid,
        cols[iName] || sid,
        Number(Number(cols[iLat]).toFixed(5)),
        Number(Number(cols[iLng]).toFixed(5)),
      ]);
    }
  }
  console.log('Resolved stops:', stopsById.size);

  // 5. Build output JSONs
  const publicRoutes = [];
  const schoolRoutes = [];
  const stopsByGroup = new Map(); // groupFileKey -> { [routeKey]: [[id, name, lat, lng], ...] }

  for (const pat of bestPatternByKey.values()) {
    const resolvedStops = pat.stopIds.map((sid) => stopsById.get(sid)).filter(Boolean);
    if (resolvedStops.length < 2) continue;

    const firstStopName = resolvedStops[0][1].split(',')[0].trim();
    const lastStopName = resolvedStops[resolvedStops.length - 1][1].split(',')[0].trim();
    const description =
      pat.headsign && pat.headsign.toLowerCase() !== firstStopName.toLowerCase()
        ? `${firstStopName} to ${pat.headsign}`
        : `${firstStopName} to ${lastStopName}`;

    const group = getRouteGroup(pat.route.number);
    const groupFile = `${pat.route.isSchool ? 'school' : 'bus'}-${group}`;

    const entry = {
      key: pat.key,
      number: pat.route.number,
      group,
      groupFile,
      description,
      directionId: pat.directionId,
      stopCount: resolvedStops.length,
      isSchool: pat.route.isSchool,
    };

    if (pat.route.isSchool) schoolRoutes.push(entry);
    else publicRoutes.push(entry);

    if (!stopsByGroup.has(groupFile)) stopsByGroup.set(groupFile, {});
    stopsByGroup.get(groupFile)[pat.key] = resolvedStops;
  }

  publicRoutes.sort(naturalRouteSort);
  schoolRoutes.sort(naturalRouteSort);

  const outDir = path.resolve(PROJECT_ROOT, 'public/data');
  const stopsDir = path.join(outDir, 'route-stops');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(stopsDir, { recursive: true });

  fs.writeFileSync(path.join(outDir, 'bus-routes.json'), JSON.stringify(publicRoutes));
  fs.writeFileSync(path.join(outDir, 'school-routes.json'), JSON.stringify(schoolRoutes));

  let totalStopsBytes = 0;
  for (const [groupFile, mapObj] of stopsByGroup.entries()) {
    const str = JSON.stringify(mapObj);
    totalStopsBytes += str.length;
    fs.writeFileSync(path.join(stopsDir, `${groupFile}.json`), str);
  }

  console.log('=== SUMMARY ===');
  console.log('Public bus route-directions:', publicRoutes.length);
  console.log('School bus route-directions:', schoolRoutes.length);
  console.log('Route-stops chunk files:', stopsByGroup.size, `(${(totalStopsBytes / (1024 * 1024)).toFixed(2)} MB total)`);

  const r115 = publicRoutes.filter((r) => r.number === '115');
  console.log('Route 115 check:', r115);
  for (const r of r115) {
    const stops = stopsByGroup.get(r.groupFile)?.[r.key] || [];
    console.log(`  115 (${r.key}) stops: ${stops.length}, first="${stops[0]?.[1]}", last="${stops[stops.length - 1]?.[1]}"`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
