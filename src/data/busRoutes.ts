import type { BusRouteCatalogItem } from '../types/transit';

export const BUS_ROUTE_GROUPS = [
  '000',
  '100',
  '200',
  '300',
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
  'A00',
  'B00',
  'M00',
  'N00',
  'S00',
  'W00',
];

// Real NSW bus routes matching TripView's grouped route picker
export const SYDNEY_BUS_ROUTES: BusRouteCatalogItem[] = [
  // 000 (00–99)
  { number: '2', group: '000', description: 'Wollongong to Stanwell Park via Thirroul', originQuery: 'Wollongong Station', destinationQuery: 'Stanwell Park' },
  { number: '2', group: '000', description: 'Stanwell Park to Wollongong via Thirroul', originQuery: 'Stanwell Park', destinationQuery: 'Wollongong Station' },
  { number: '3', group: '000', description: 'Wollongong to Bellambi via Towradgi (Loop Service)', originQuery: 'Wollongong Station', destinationQuery: 'Bellambi' },
  { number: '6', group: '000', description: 'Wollongong to Mount Pleasant (Loop Service)', originQuery: 'Wollongong Station', destinationQuery: 'Mount Pleasant' },
  { number: '7', group: '000', description: 'Wollongong to Bellambi (Loop Service)', originQuery: 'Wollongong Station', destinationQuery: 'Bellambi' },
  { number: '8', group: '000', description: 'Wollongong to Bellambi via Balgownie (Loop Service)', originQuery: 'Wollongong Station', destinationQuery: 'Balgownie' },
  { number: '9', group: '000', description: 'UOW North Gong Shuttle via Ring Road', originQuery: 'North Wollongong Station', destinationQuery: 'University of Wollongong' },
  { number: '9N', group: '000', description: 'UOW North Gong Shuttle', originQuery: 'North Wollongong Station', destinationQuery: 'University of Wollongong' },
  { number: '10', group: '000', description: 'Wollongong to West Wollongong (Loop Service)', originQuery: 'Wollongong Station', destinationQuery: 'West Wollongong' },
  { number: '10', group: '000', description: 'Warnervale to Tuggerah via Wyee', originQuery: 'Warnervale Station', destinationQuery: 'Tuggerah Station' },
  { number: '10X', group: '000', description: 'Newcastle Interchange to Charlestown (Express Service)', originQuery: 'Newcastle Interchange', destinationQuery: 'Charlestown Square' },
  { number: '51', group: '000', description: 'Gosford to Woy Woy via Umina Beach', originQuery: 'Gosford Station', destinationQuery: 'Woy Woy Station' },

  // 100
  { number: '100', group: '100', description: 'Taronga Zoo to City QVB via Mosman', originQuery: 'Taronga Zoo Wharf', destinationQuery: 'QVB York St' },
  { number: '114', group: '100', description: 'Royal North Shore Hospital to Balmoral', originQuery: 'St Leonards Station', destinationQuery: 'Balmoral Beach' },
  { number: '120', group: '100', description: 'Chatswood to City QVB via Willoughby', originQuery: 'Chatswood Station', destinationQuery: 'QVB York St' },
  { number: '144', group: '100', description: 'Chatswood to Manly via Royal North Shore Hospital', originQuery: 'Chatswood Station', destinationQuery: 'Manly Wharf' },
  { number: '160X', group: '100', description: 'Chatswood to Dee Why (Express Service)', originQuery: 'Chatswood Station', destinationQuery: 'Dee Why' },
  { number: '166', group: '100', description: 'Manly to Warringah Mall via Brookvale', originQuery: 'Manly Wharf', destinationQuery: 'Warringah Mall' },
  { number: '173X', group: '100', description: 'Wynyard to Narraweena (Express Service)', originQuery: 'Wynyard Station', destinationQuery: 'Narraweena' },
  { number: '180', group: '100', description: 'Warringah Mall to Collaroy Plateau', originQuery: 'Warringah Mall', destinationQuery: 'Collaroy Plateau' },
  { number: '194', group: '100', description: 'St Ives to City QVB via East Lindfield', originQuery: 'St Ives Shopping Village', destinationQuery: 'QVB York St' },
  { number: '197', group: '100', description: 'Macquarie University to Mona Vale via Gordon', originQuery: 'Macquarie University Station', destinationQuery: 'Mona Vale' },

  // 200
  { number: '200', group: '200', description: 'Bondi Junction to Gore Hill via City', originQuery: 'Bondi Junction Station', destinationQuery: 'St Leonards Station' },
  { number: '207', group: '200', description: 'City Wynyard to East Lindfield via Northbridge', originQuery: 'Wynyard Station', destinationQuery: 'East Lindfield' },
  { number: '225', group: '200', description: 'Neutral Bay Wharf to Cremorne Point', originQuery: 'Neutral Bay Wharf', destinationQuery: 'Cremorne Point' },
  { number: '230', group: '200', description: 'Milsons Point to Mosman Wharf', originQuery: 'Milsons Point Station', destinationQuery: 'Mosman Wharf' },
  { number: '252', group: '200', description: 'Lane Cove West to City King St Wharf', originQuery: 'Lane Cove', destinationQuery: 'Wynyard Station' },
  { number: '257', group: '200', description: 'Chatswood to Balmoral via Crows Nest', originQuery: 'Chatswood Station', destinationQuery: 'Balmoral Beach' },
  { number: '261', group: '200', description: 'Longueville to City King St Wharf', originQuery: 'Longueville', destinationQuery: 'Wynyard Station' },
  { number: '270', group: '200', description: 'Terrey Hills to City Wynyard via Chatswood', originQuery: 'Terrey Hills', destinationQuery: 'Wynyard Station' },
  { number: '279', group: '200', description: 'Chatswood to Frenchs Forest via Roseville', originQuery: 'Chatswood Station', destinationQuery: 'Frenchs Forest' },
  { number: '288', group: '200', description: 'Epping to City Town Hall via Macquarie Park', originQuery: 'Epping Station', destinationQuery: 'Town Hall Station' },
  { number: '292', group: '200', description: 'Marsfield to City Town Hall via Macquarie Centre', originQuery: 'Macquarie Centre', destinationQuery: 'Town Hall Station' },

  // 300
  { number: '300', group: '300', description: 'Eastgardens to Circular Quay (Loop Service)', originQuery: 'Eastgardens', destinationQuery: 'Circular Quay' },
  { number: '304', group: '300', description: 'Rosebery to Circular Quay via Green Square', originQuery: 'Green Square Station', destinationQuery: 'Circular Quay' },
  { number: '311', group: '300', description: 'Central to Millers Point via Woolloomooloo', originQuery: 'Central Station', destinationQuery: 'Millers Point' },
  { number: '320', group: '300', description: 'Gore Hill to Mascot via City & Green Square', originQuery: 'St Leonards Station', destinationQuery: 'Mascot Station' },
  { number: '324', group: '300', description: 'Watsons Bay to Walsh Bay via Edgecliff', originQuery: 'Watsons Bay Wharf', destinationQuery: 'Circular Quay' },
  { number: '333', group: '300', description: 'North Bondi to Circular Quay via Bondi Junction', originQuery: 'North Bondi', destinationQuery: 'Circular Quay' },
  { number: '343', group: '300', description: 'Kingsford to Chatswood via City & Rosebery', originQuery: 'Kingsford', destinationQuery: 'Chatswood Station' },
  { number: '370', group: '300', description: 'Coogee to Glebe Point via UNSW & Newtown', originQuery: 'Coogee Beach', destinationQuery: 'Glebe Point' },
  { number: '373', group: '300', description: 'Coogee to Circular Quay via Taylor Square', originQuery: 'Coogee Beach', destinationQuery: 'Circular Quay' },
  { number: '380', group: '300', description: 'Watsons Bay to Bondi Junction via North Bondi', originQuery: 'Watsons Bay Wharf', destinationQuery: 'Bondi Junction Station' },
  { number: '389', group: '300', description: 'North Bondi to Pyrmont via Paddington & City', originQuery: 'North Bondi', destinationQuery: 'Pyrmont' },
  { number: '392', group: '300', description: 'Little Bay to Circular Quay via Maroubra', originQuery: 'Maroubra Junction', destinationQuery: 'Circular Quay' },
  { number: '396', group: '300', description: 'Maroubra Beach to Circular Quay via Kingsford', originQuery: 'Maroubra Beach', destinationQuery: 'Circular Quay' },

  // 400
  { number: '400', group: '400', description: 'Burwood to Bondi Junction via Airport', originQuery: 'Burwood Station', destinationQuery: 'Bondi Junction Station' },
  { number: '412', group: '400', description: 'Campsie to City Martin Place via Earlwood', originQuery: 'Campsie Station', destinationQuery: 'Martin Place' },
  { number: '418', group: '400', description: 'Burwood to Bondi Junction via Sydenham', originQuery: 'Burwood Station', destinationQuery: 'Bondi Junction Station' },
  { number: '420', group: '400', description: 'Burwood to Eastgardens via Sydney Airport', originQuery: 'Burwood Station', destinationQuery: 'Eastgardens' },
  { number: '422', group: '400', description: 'Kogarah to City Martin Place via Newtown', originQuery: 'Kogarah Station', destinationQuery: 'Central Station' },
  { number: '423', group: '400', description: 'Kingsgrove to City Martin Place via Marrickville', originQuery: 'Kingsgrove Station', destinationQuery: 'Town Hall Station' },
  { number: '431', group: '400', description: 'Glebe Point to City Martin Place', originQuery: 'Glebe Point', destinationQuery: 'Town Hall Station' },
  { number: '438X', group: '400', description: 'Abbotsford to City Martin Place (Express)', originQuery: 'Abbotsford', destinationQuery: 'Town Hall Station' },
  { number: '440', group: '400', description: 'Rozelle to Bronte via Central & Bondi Junction', originQuery: 'Rozelle', destinationQuery: 'Bronte Beach' },
  { number: '461X', group: '400', description: 'Burwood to City Domain via Parramatta Rd', originQuery: 'Burwood Station', destinationQuery: 'Town Hall Station' },

  // 500
  { number: '500X', group: '500', description: 'West Ryde to City Hyde Park (Express)', originQuery: 'West Ryde Station', destinationQuery: 'Town Hall Station' },
  { number: '501', group: '500', description: 'Parramatta to Central via Ryde & Drummoyne', originQuery: 'Parramatta Station', destinationQuery: 'Central Station' },
  { number: '506', group: '500', description: 'Macquarie University to City Domain via Hunters Hill', originQuery: 'Macquarie University Station', destinationQuery: 'Town Hall Station' },
  { number: '525', group: '500', description: 'Parramatta to Burwood via Olympic Park', originQuery: 'Parramatta Station', destinationQuery: 'Burwood Station' },
  { number: '530', group: '500', description: 'Burwood to Chatswood via Drummoyne & Lane Cove', originQuery: 'Burwood Station', destinationQuery: 'Chatswood Station' },
  { number: '545', group: '500', description: 'Parramatta to Chatswood via Macquarie Park', originQuery: 'Parramatta Station', destinationQuery: 'Chatswood Station' },
  { number: '550', group: '500', description: 'Parramatta to Macquarie Park via Epping', originQuery: 'Parramatta Station', destinationQuery: 'Macquarie Park Station' },
  { number: '575', group: '500', description: 'Hornsby to Macquarie University via Turramurra', originQuery: 'Hornsby Station', destinationQuery: 'Macquarie University Station' },
  { number: '582', group: '500', description: 'Gordon Station to St Ives Loop', originQuery: 'Gordon Station', destinationQuery: 'St Ives Shopping Village' },
  { number: '595', group: '500', description: 'Hornsby to Mount Colah Loop', originQuery: 'Hornsby Station', destinationQuery: 'Mount Colah Station' },

  // 600
  { number: '600', group: '600', description: 'Parramatta to Hornsby via Castle Hill', originQuery: 'Parramatta Station', destinationQuery: 'Hornsby Station' },
  { number: '607X', group: '600', description: 'Rouse Hill to City QVB via M2', originQuery: 'Rouse Hill Station', destinationQuery: 'QVB York St' },
  { number: '610X', group: '600', description: 'Rouse Hill to City QVB via Castle Hill & M2', originQuery: 'Castle Hill Station', destinationQuery: 'QVB York St' },
  { number: '612X', group: '600', description: 'Riley T-Way to North Sydney via M2', originQuery: 'Bella Vista Station', destinationQuery: 'North Sydney Station' },
  { number: '620X', group: '600', description: 'Dural to City QVB via Cherrybrook & M2', originQuery: 'Cherrybrook Station', destinationQuery: 'QVB York St' },
  { number: '630', group: '600', description: 'Blacktown to Macquarie Park via Baulkham Hills', originQuery: 'Blacktown Station', destinationQuery: 'Macquarie Park Station' },
  { number: '665', group: '600', description: 'Parramatta to Rouse Hill via T-Way', originQuery: 'Parramatta Station', destinationQuery: 'Rouse Hill Station' },

  // 700
  { number: '700', group: '700', description: 'Blacktown to Parramatta via Prospect', originQuery: 'Blacktown Station', destinationQuery: 'Parramatta Station' },
  { number: '705', group: '700', description: 'Blacktown to Parramatta via Toongabbie', originQuery: 'Blacktown Station', destinationQuery: 'Parramatta Station' },
  { number: '730', group: '700', description: 'Blacktown to Castle Hill via Norwest', originQuery: 'Blacktown Station', destinationQuery: 'Castle Hill Station' },
  { number: '750', group: '700', description: 'Blacktown to Mount Druitt via Plumpton', originQuery: 'Blacktown Station', destinationQuery: 'Mount Druitt Station' },
  { number: '780', group: '700', description: 'Penrith to Mount Druitt via St Marys', originQuery: 'Penrith Station', destinationQuery: 'Mount Druitt Station' },

  // 800
  { number: '800', group: '800', description: 'Blacktown to Fairfield via Wetherill Park', originQuery: 'Blacktown Station', destinationQuery: 'Fairfield Station' },
  { number: '802', group: '800', description: 'Liverpool to Parramatta via Fairfield', originQuery: 'Liverpool Station', destinationQuery: 'Parramatta Station' },
  { number: '820', group: '800', description: 'Merrylands to Guildford via South Granville', originQuery: 'Merrylands Station', destinationQuery: 'Guildford Station' },
  { number: '851', group: '800', description: 'Liverpool to Carnes Hill via Hoxton Park', originQuery: 'Liverpool Station', destinationQuery: 'Carnes Hill' },
  { number: '890', group: '800', description: 'Campbelltown to Macarthur via Rosemeadow', originQuery: 'Campbelltown Station', destinationQuery: 'Macarthur Station' },

  // 900
  { number: '900', group: '900', description: 'Burwood to Hurstville via Campsie', originQuery: 'Burwood Station', destinationQuery: 'Hurstville Station' },
  { number: '902', group: '900', description: 'Holsworthy to Liverpool via Moorebank', originQuery: 'Holsworthy Station', destinationQuery: 'Liverpool Station' },
  { number: '903', group: '900', description: 'Bankstown to Liverpool via Milperra', originQuery: 'Bankstown Station', destinationQuery: 'Liverpool Station' },
  { number: '911', group: '900', description: 'Hurstville to Bankstown via Peakhurst', originQuery: 'Hurstville Station', destinationQuery: 'Bankstown Station' },
  { number: '920', group: '900', description: 'Parramatta to Bankstown via Auburn', originQuery: 'Parramatta Station', destinationQuery: 'Bankstown Station' },
  { number: '941', group: '900', description: 'Hurstville to Bankstown via Riverwood', originQuery: 'Hurstville Station', destinationQuery: 'Bankstown Station' },
  { number: '960', group: '900', description: 'Bankstown to Sutherland via Menai', originQuery: 'Bankstown Station', destinationQuery: 'Sutherland Station' },
  { number: '970', group: '900', description: 'Miranda to Hurstville via Sylvania', originQuery: 'Miranda Station', destinationQuery: 'Hurstville Station' },
  { number: '985', group: '900', description: 'Miranda to Cronulla via Caringbah', originQuery: 'Miranda Station', destinationQuery: 'Cronulla Station' },

  // A00
  { number: 'A1', group: 'A00', description: 'Artarmon Industrial Shuttle', originQuery: 'Artarmon Station', destinationQuery: 'Artarmon' },

  // B00
  { number: 'B1', group: 'B00', description: 'Mona Vale to City Wynyard (B-Line Rapid)', originQuery: 'Mona Vale', destinationQuery: 'Wynyard Station' },

  // M00
  { number: 'M60', group: 'M00', description: 'Parramatta to Hornsby via Castle Hill (Metrobus)', originQuery: 'Parramatta Station', destinationQuery: 'Hornsby Station' },
  { number: 'M90', group: 'M00', description: 'Burwood to Liverpool via Bankstown (Metrobus)', originQuery: 'Burwood Station', destinationQuery: 'Liverpool Station' },
  { number: 'M91', group: 'M00', description: 'Parramatta to Hurstville via Bankstown (Metrobus)', originQuery: 'Parramatta Station', destinationQuery: 'Hurstville Station' },
  { number: 'M92', group: 'M00', description: 'Parramatta to Sutherland via Bankstown (Metrobus)', originQuery: 'Parramatta Station', destinationQuery: 'Sutherland Station' },

  // N00 (NightRide)
  { number: 'N10', group: 'N00', description: 'NightRide: City Town Hall to Sutherland', originQuery: 'Town Hall Station', destinationQuery: 'Sutherland Station' },
  { number: 'N20', group: 'N00', description: 'NightRide: City Town Hall to Rockdale / Riverwood', originQuery: 'Town Hall Station', destinationQuery: 'Riverwood Station' },
  { number: 'N60', group: 'N00', description: 'NightRide: City Town Hall to Fairfield', originQuery: 'Town Hall Station', destinationQuery: 'Fairfield Station' },
  { number: 'N70', group: 'N00', description: 'NightRide: City Town Hall to Penrith via Parramatta', originQuery: 'Town Hall Station', destinationQuery: 'Penrith Station' },
  { number: 'N80', group: 'N00', description: 'NightRide: City Town Hall to Hornsby via Strathfield', originQuery: 'Town Hall Station', destinationQuery: 'Hornsby Station' },
  { number: 'N90', group: 'N00', description: 'NightRide: City Town Hall to Hornsby via Chatswood', originQuery: 'Town Hall Station', destinationQuery: 'Hornsby Station' },

  // S00
  { number: 'S1', group: 'S00', description: 'Gordon Station to Killara High School (School Service)', originQuery: 'Gordon Station', destinationQuery: 'Killara High School', isSchool: true },
  { number: 'S10', group: 'S00', description: 'Chatswood Station to North Sydney High (School Service)', originQuery: 'Chatswood Station', destinationQuery: 'North Sydney Station', isSchool: true },
  { number: 'S14', group: 'S00', description: 'Bondi Junction to Waverley College (School Service)', originQuery: 'Bondi Junction Station', destinationQuery: 'Waverley College', isSchool: true },
  { number: 'S41', group: 'S00', description: 'Parramatta to King\'s School (School Service)', originQuery: 'Parramatta Station', destinationQuery: 'North Parramatta', isSchool: true },

  // W00
  { number: 'W1', group: 'W00', description: 'Wollongong Shuttle (Gong Shuttle Loop)', originQuery: 'Wollongong Station', destinationQuery: 'University of Wollongong' },
  { number: 'W2', group: 'W00', description: 'Wollongong Hospital to Fairy Meadow', originQuery: 'Wollongong Station', destinationQuery: 'Fairy Meadow Station' },
];

export const SCHOOL_BUS_ROUTES: BusRouteCatalogItem[] = [
  { number: '551', group: '500', description: 'Gordon Station to Killara High School', originQuery: 'Gordon Station', destinationQuery: 'Killara', isSchool: true },
  { number: '560', group: '500', description: 'Gordon Station to East Killara Schools', originQuery: 'Gordon Station', destinationQuery: 'East Killara', isSchool: true },
  { number: '577', group: '500', description: 'Turramurra Station to Knox Grammar', originQuery: 'Turramurra Station', destinationQuery: 'Wahroonga', isSchool: true },
  { number: '589', group: '500', description: 'Hornsby Station to Barker College & Normanhurst Boys', originQuery: 'Hornsby Station', destinationQuery: 'Normanhurst Station', isSchool: true },
  { number: '601', group: '600', description: 'Castle Hill to Cherrybrook Tech High', originQuery: 'Castle Hill Station', destinationQuery: 'Cherrybrook', isSchool: true },
  { number: '619', group: '600', description: 'Epping to Oakhill College', originQuery: 'Epping Station', destinationQuery: 'Castle Hill', isSchool: true },
  { number: '711', group: '700', description: 'Blacktown to Hills Sports High', originQuery: 'Blacktown Station', destinationQuery: 'Seven Hills Station', isSchool: true },
  { number: '801', group: '800', description: 'Liverpool to Casula High School', originQuery: 'Liverpool Station', destinationQuery: 'Casula Station', isSchool: true },
  { number: '901', group: '900', description: 'Sutherland to Kirrawee High School', originQuery: 'Sutherland Station', destinationQuery: 'Kirrawee Station', isSchool: true },
  { number: 'S1', group: 'S00', description: 'Gordon to Killara High School', originQuery: 'Gordon Station', destinationQuery: 'Killara Station', isSchool: true },
  { number: 'S10', group: 'S00', description: 'Chatswood to North Sydney Schools', originQuery: 'Chatswood Station', destinationQuery: 'North Sydney Station', isSchool: true },
  { number: 'S14', group: 'S00', description: 'Bondi Junction to Eastern Suburbs Schools', originQuery: 'Bondi Junction Station', destinationQuery: 'Waverley', isSchool: true },
];

export const SYDNEY_SUBURBS: string[] = [
  'Artarmon', 'Ashfield', 'Balmain', 'Bankstown', 'Barangaroo', 'Baulkham Hills',
  'Blacktown', 'Bondi Beach', 'Bondi Junction', 'Burwood', 'Campbelltown', 'Castle Hill',
  'Chatswood', 'Circular Quay', 'Coogee', 'Cremorne', 'Cronulla', 'Crows Nest',
  'Darling Harbour', 'Dee Why', 'Double Bay', 'Drummoyne', 'Eastwood', 'Edgecliff',
  'Epping', 'Fairfield', 'Glebe', 'Gordon', 'Green Square', 'Hornsby',
  'Hurstville', 'Kellyville', 'Killara', 'Kingsford', 'Kogarah', 'Lane Cove',
  'Leichhardt', 'Lidcombe', 'Lindfield', 'Liverpool', 'Macquarie Park', 'Manly',
  'Maroubra', 'Marrickville', 'Mascot', 'Milsons Point', 'Miranda', 'Mona Vale',
  'Mosman', 'Neutral Bay', 'Newtown', 'North Ryde', 'North Sydney', 'Paddington',
  'Parramatta', 'Penrith', 'Pymble', 'Pyrmont', 'Randwick', 'Redfern',
  'Rhodes', 'Rose Bay', 'Roseville', 'Rouse Hill', 'St Ives', 'St Leonards',
  'Strathfield', 'Surry Hills', 'Sutherland', 'Sydenham', 'Sydney CBD', 'Turramurra',
  'Wahroonga', 'Waterloo', 'Watsons Bay', 'Westmead', 'Willoughby', 'Wolli Creek',
  'Wollongong', 'Wynyard', 'Zetland',
];
