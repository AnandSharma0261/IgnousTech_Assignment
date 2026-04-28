/**
 * Approximate geographic centroids for US states + territories.
 * Used for Tier 1 (country view) state-level aggregation bubbles.
 * Keys are lowercased to match the dataset's `state` column.
 */
export interface StateCentroid {
  name: string;
  abbr: string;
  lat: number;
  lng: number;
}

export const STATE_CENTROIDS: Record<string, StateCentroid> = {
  alabama:                { name: "Alabama",              abbr: "AL", lat: 32.806671,  lng: -86.791130 },
  alaska:                 { name: "Alaska",               abbr: "AK", lat: 61.370716,  lng: -152.404419 },
  arizona:                { name: "Arizona",              abbr: "AZ", lat: 33.729759,  lng: -111.431221 },
  arkansas:               { name: "Arkansas",             abbr: "AR", lat: 34.969704,  lng: -92.373123 },
  california:             { name: "California",           abbr: "CA", lat: 36.116203,  lng: -119.681564 },
  colorado:               { name: "Colorado",             abbr: "CO", lat: 39.059811,  lng: -105.311104 },
  connecticut:            { name: "Connecticut",          abbr: "CT", lat: 41.597782,  lng: -72.755371 },
  delaware:               { name: "Delaware",             abbr: "DE", lat: 39.318523,  lng: -75.507141 },
  "district of columbia": { name: "District of Columbia", abbr: "DC", lat: 38.897438,  lng: -77.026817 },
  florida:                { name: "Florida",              abbr: "FL", lat: 27.766279,  lng: -81.686783 },
  georgia:                { name: "Georgia",              abbr: "GA", lat: 33.040619,  lng: -83.643074 },
  hawaii:                 { name: "Hawaii",               abbr: "HI", lat: 21.094318,  lng: -157.498337 },
  idaho:                  { name: "Idaho",                abbr: "ID", lat: 44.240459,  lng: -114.478828 },
  illinois:               { name: "Illinois",             abbr: "IL", lat: 40.349457,  lng: -88.986137 },
  indiana:                { name: "Indiana",              abbr: "IN", lat: 39.849426,  lng: -86.258278 },
  iowa:                   { name: "Iowa",                 abbr: "IA", lat: 42.011539,  lng: -93.210526 },
  kansas:                 { name: "Kansas",               abbr: "KS", lat: 38.526600,  lng: -96.726486 },
  kentucky:               { name: "Kentucky",             abbr: "KY", lat: 37.668140,  lng: -84.670067 },
  louisiana:              { name: "Louisiana",            abbr: "LA", lat: 31.169546,  lng: -91.867805 },
  maine:                  { name: "Maine",                abbr: "ME", lat: 44.693947,  lng: -69.381927 },
  maryland:               { name: "Maryland",             abbr: "MD", lat: 39.063946,  lng: -76.802101 },
  massachusetts:          { name: "Massachusetts",        abbr: "MA", lat: 42.230171,  lng: -71.530106 },
  michigan:               { name: "Michigan",             abbr: "MI", lat: 43.326618,  lng: -84.536095 },
  minnesota:              { name: "Minnesota",            abbr: "MN", lat: 45.694454,  lng: -93.900192 },
  mississippi:            { name: "Mississippi",          abbr: "MS", lat: 32.741646,  lng: -89.678696 },
  missouri:               { name: "Missouri",             abbr: "MO", lat: 38.456085,  lng: -92.288368 },
  montana:                { name: "Montana",              abbr: "MT", lat: 46.921925,  lng: -110.454353 },
  nebraska:               { name: "Nebraska",             abbr: "NE", lat: 41.125370,  lng: -98.268082 },
  nevada:                 { name: "Nevada",               abbr: "NV", lat: 38.313515,  lng: -117.055374 },
  "new hampshire":        { name: "New Hampshire",        abbr: "NH", lat: 43.452492,  lng: -71.563896 },
  "new jersey":           { name: "New Jersey",           abbr: "NJ", lat: 40.298904,  lng: -74.521011 },
  "new mexico":           { name: "New Mexico",           abbr: "NM", lat: 34.840515,  lng: -106.248482 },
  "new york":             { name: "New York",             abbr: "NY", lat: 42.165726,  lng: -74.948051 },
  "north carolina":       { name: "North Carolina",       abbr: "NC", lat: 35.630066,  lng: -79.806419 },
  "north dakota":         { name: "North Dakota",         abbr: "ND", lat: 47.528912,  lng: -99.784012 },
  ohio:                   { name: "Ohio",                 abbr: "OH", lat: 40.388783,  lng: -82.764915 },
  oklahoma:               { name: "Oklahoma",             abbr: "OK", lat: 35.565342,  lng: -96.928917 },
  oregon:                 { name: "Oregon",               abbr: "OR", lat: 44.572021,  lng: -122.070938 },
  pennsylvania:           { name: "Pennsylvania",         abbr: "PA", lat: 40.590752,  lng: -77.209755 },
  "rhode island":         { name: "Rhode Island",         abbr: "RI", lat: 41.680893,  lng: -71.511780 },
  "south carolina":       { name: "South Carolina",       abbr: "SC", lat: 33.856892,  lng: -80.945007 },
  "south dakota":         { name: "South Dakota",         abbr: "SD", lat: 44.299782,  lng: -99.438828 },
  tennessee:              { name: "Tennessee",            abbr: "TN", lat: 35.747845,  lng: -86.692345 },
  texas:                  { name: "Texas",                abbr: "TX", lat: 31.054487,  lng: -97.563461 },
  utah:                   { name: "Utah",                 abbr: "UT", lat: 40.150032,  lng: -111.862434 },
  vermont:                { name: "Vermont",              abbr: "VT", lat: 44.045876,  lng: -72.710686 },
  virginia:               { name: "Virginia",             abbr: "VA", lat: 37.769337,  lng: -78.169968 },
  washington:             { name: "Washington",           abbr: "WA", lat: 47.400902,  lng: -121.490494 },
  "west virginia":        { name: "West Virginia",        abbr: "WV", lat: 38.491226,  lng: -80.954453 },
  wisconsin:              { name: "Wisconsin",            abbr: "WI", lat: 44.268543,  lng: -89.616508 },
  wyoming:                { name: "Wyoming",              abbr: "WY", lat: 42.755966,  lng: -107.302490 },
  // territories present in the dataset
  "puerto rico":          { name: "Puerto Rico",          abbr: "PR", lat: 18.220833,  lng: -66.590149 },
  "u.s. virgin islands":  { name: "U.S. Virgin Islands",  abbr: "VI", lat: 18.335765,  lng: -64.896335 },
  guam:                   { name: "Guam",                 abbr: "GU", lat: 13.444304,  lng: 144.793732 },
  "american samoa":       { name: "American Samoa",       abbr: "AS", lat: -14.270972, lng: -170.132217 },
};

export function lookupCentroid(state: string): StateCentroid | undefined {
  return STATE_CENTROIDS[state.trim().toLowerCase()];
}
