// Complete A-to-Z World Countries & IANA Time Zones dataset (DST-accurate via Intl.DateTimeFormat)

export type WorldRegion = 'Asia' | 'Europe' | 'Americas' | 'Africa' | 'Oceania';

export interface CountryTimezone {
  id: string;
  country: string;
  capital: string;
  code: string;
  tz: string;
  region: WorldRegion;
}

export const WORLD_COUNTRIES_AZ: CountryTimezone[] = [
  { id: 'af', country: 'Afghanistan', capital: 'Kabul', code: 'AF', tz: 'Asia/Kabul', region: 'Asia' },
  { id: 'al', country: 'Albania', capital: 'Tirana', code: 'AL', tz: 'Europe/Tirane', region: 'Europe' },
  { id: 'dz', country: 'Algeria', capital: 'Algiers', code: 'DZ', tz: 'Africa/Algiers', region: 'Africa' },
  { id: 'ad', country: 'Andorra', capital: 'Andorra la Vella', code: 'AD', tz: 'Europe/Andorra', region: 'Europe' },
  { id: 'ao', country: 'Angola', capital: 'Luanda', code: 'AO', tz: 'Africa/Luanda', region: 'Africa' },
  { id: 'ag', country: 'Antigua and Barbuda', capital: "St. John's", code: 'AG', tz: 'America/Antigua', region: 'Americas' },
  { id: 'ar', country: 'Argentina', capital: 'Buenos Aires', code: 'AR', tz: 'America/Argentina/Buenos_Aires', region: 'Americas' },
  { id: 'am', country: 'Armenia', capital: 'Yerevan', code: 'AM', tz: 'Asia/Yerevan', region: 'Asia' },
  { id: 'au-syd', country: 'Australia (Sydney)', capital: 'Sydney / Canberra', code: 'AU', tz: 'Australia/Sydney', region: 'Oceania' },
  { id: 'au-per', country: 'Australia (Perth)', capital: 'Perth', code: 'AU', tz: 'Australia/Perth', region: 'Oceania' },
  { id: 'at', country: 'Austria', capital: 'Vienna', code: 'AT', tz: 'Europe/Vienna', region: 'Europe' },
  { id: 'az', country: 'Azerbaijan', capital: 'Baku', code: 'AZ', tz: 'Asia/Baku', region: 'Asia' },
  { id: 'bs', country: 'Bahamas', capital: 'Nassau', code: 'BS', tz: 'America/Nassau', region: 'Americas' },
  { id: 'bh', country: 'Bahrain', capital: 'Manama', code: 'BH', tz: 'Asia/Bahrain', region: 'Asia' },
  { id: 'bd', country: 'Bangladesh', capital: 'Dhaka', code: 'BD', tz: 'Asia/Dhaka', region: 'Asia' },
  { id: 'bb', country: 'Barbados', capital: 'Bridgetown', code: 'BB', tz: 'America/Barbados', region: 'Americas' },
  { id: 'by', country: 'Belarus', capital: 'Minsk', code: 'BY', tz: 'Europe/Minsk', region: 'Europe' },
  { id: 'be', country: 'Belgium', capital: 'Brussels', code: 'BE', tz: 'Europe/Brussels', region: 'Europe' },
  { id: 'bz', country: 'Belize', capital: 'Belmopan', code: 'BZ', tz: 'America/Belize', region: 'Americas' },
  { id: 'bj', country: 'Benin', capital: 'Porto-Novo', code: 'BJ', tz: 'Africa/Porto-Novo', region: 'Africa' },
  { id: 'bt', country: 'Bhutan', capital: 'Thimphu', code: 'BT', tz: 'Asia/Thimphu', region: 'Asia' },
  { id: 'bo', country: 'Bolivia', capital: 'La Paz', code: 'BO', tz: 'America/La_Paz', region: 'Americas' },
  { id: 'ba', country: 'Bosnia and Herzegovina', capital: 'Sarajevo', code: 'BA', tz: 'Europe/Sarajevo', region: 'Europe' },
  { id: 'bw', country: 'Botswana', capital: 'Gaborone', code: 'BW', tz: 'Africa/Gaborone', region: 'Africa' },
  { id: 'br', country: 'Brazil', capital: 'São Paulo / Brasília', code: 'BR', tz: 'America/Sao_Paulo', region: 'Americas' },
  { id: 'bn', country: 'Brunei', capital: 'Bandar Seri Begawan', code: 'BN', tz: 'Asia/Brunei', region: 'Asia' },
  { id: 'bg', country: 'Bulgaria', capital: 'Sofia', code: 'BG', tz: 'Europe/Sofia', region: 'Europe' },
  { id: 'bf', country: 'Burkina Faso', capital: 'Ouagadougou', code: 'BF', tz: 'Africa/Ouagadougou', region: 'Africa' },
  { id: 'bi', country: 'Burundi', capital: 'Gitega', code: 'BI', tz: 'Africa/Bujumbura', region: 'Africa' },
  { id: 'cv', country: 'Cabo Verde', capital: 'Praia', code: 'CV', tz: 'Atlantic/Cape_Verde', region: 'Africa' },
  { id: 'kh', country: 'Cambodia', capital: 'Phnom Penh', code: 'KH', tz: 'Asia/Phnom_Penh', region: 'Asia' },
  { id: 'cm', country: 'Cameroon', capital: 'Yaoundé', code: 'CM', tz: 'Africa/Douala', region: 'Africa' },
  { id: 'ca-tor', country: 'Canada (Toronto)', capital: 'Toronto / Ottawa', code: 'CA', tz: 'America/Toronto', region: 'Americas' },
  { id: 'ca-van', country: 'Canada (Vancouver)', capital: 'Vancouver', code: 'CA', tz: 'America/Vancouver', region: 'Americas' },
  { id: 'cf', country: 'Central African Republic', capital: 'Bangui', code: 'CF', tz: 'Africa/Bangui', region: 'Africa' },
  { id: 'td', country: 'Chad', capital: "N'Djamena", code: 'TD', tz: 'Africa/Ndjamena', region: 'Africa' },
  { id: 'cl', country: 'Chile', capital: 'Santiago', code: 'CL', tz: 'America/Santiago', region: 'Americas' },
  { id: 'cn', country: 'China', capital: 'Beijing / Shanghai', code: 'CN', tz: 'Asia/Shanghai', region: 'Asia' },
  { id: 'co', country: 'Colombia', capital: 'Bogotá', code: 'CO', tz: 'America/Bogota', region: 'Americas' },
  { id: 'km', country: 'Comoros', capital: 'Moroni', code: 'KM', tz: 'Indian/Comoro', region: 'Africa' },
  { id: 'cg', country: 'Congo (Brazzaville)', capital: 'Brazzaville', code: 'CG', tz: 'Africa/Brazzaville', region: 'Africa' },
  { id: 'cd', country: 'Congo (Kinshasa)', capital: 'Kinshasa', code: 'CD', tz: 'Africa/Kinshasa', region: 'Africa' },
  { id: 'cr', country: 'Costa Rica', capital: 'San José', code: 'CR', tz: 'America/Costa_Rica', region: 'Americas' },
  { id: 'hr', country: 'Croatia', capital: 'Zagreb', code: 'HR', tz: 'Europe/Zagreb', region: 'Europe' },
  { id: 'cu', country: 'Cuba', capital: 'Havana', code: 'CU', tz: 'America/Havana', region: 'Americas' },
  { id: 'cy', country: 'Cyprus', capital: 'Nicosia', code: 'CY', tz: 'Asia/Nicosia', region: 'Europe' },
  { id: 'cz', country: 'Czechia', capital: 'Prague', code: 'CZ', tz: 'Europe/Prague', region: 'Europe' },
  { id: 'dk', country: 'Denmark', capital: 'Copenhagen', code: 'DK', tz: 'Europe/Copenhagen', region: 'Europe' },
  { id: 'dj', country: 'Djibouti', capital: 'Djibouti', code: 'DJ', tz: 'Africa/Djibouti', region: 'Africa' },
  { id: 'dm', country: 'Dominica', capital: 'Roseau', code: 'DM', tz: 'America/Dominica', region: 'Americas' },
  { id: 'do', country: 'Dominican Republic', capital: 'Santo Domingo', code: 'DO', tz: 'America/Santo_Domingo', region: 'Americas' },
  { id: 'ec', country: 'Ecuador', capital: 'Quito', code: 'EC', tz: 'America/Guayaquil', region: 'Americas' },
  { id: 'eg', country: 'Egypt', capital: 'Cairo', code: 'EG', tz: 'Africa/Cairo', region: 'Africa' },
  { id: 'sv', country: 'El Salvador', capital: 'San Salvador', code: 'SV', tz: 'America/El_Salvador', region: 'Americas' },
  { id: 'gq', country: 'Equatorial Guinea', capital: 'Malabo', code: 'GQ', tz: 'Africa/Malabo', region: 'Africa' },
  { id: 'er', country: 'Eritrea', capital: 'Asmara', code: 'ER', tz: 'Africa/Asmara', region: 'Africa' },
  { id: 'ee', country: 'Estonia', capital: 'Tallinn', code: 'EE', tz: 'Europe/Tallinn', region: 'Europe' },
  { id: 'sz', country: 'Eswatini', capital: 'Mbabane', code: 'SZ', tz: 'Africa/Mbabane', region: 'Africa' },
  { id: 'et', country: 'Ethiopia', capital: 'Addis Ababa', code: 'ET', tz: 'Africa/Addis_Ababa', region: 'Africa' },
  { id: 'fj', country: 'Fiji', capital: 'Suva', code: 'FJ', tz: 'Pacific/Fiji', region: 'Oceania' },
  { id: 'fi', country: 'Finland', capital: 'Helsinki', code: 'FI', tz: 'Europe/Helsinki', region: 'Europe' },
  { id: 'fr', country: 'France', capital: 'Paris', code: 'FR', tz: 'Europe/Paris', region: 'Europe' },
  { id: 'ga', country: 'Gabon', capital: 'Libreville', code: 'GA', tz: 'Africa/Libreville', region: 'Africa' },
  { id: 'gm', country: 'Gambia', capital: 'Banjul', code: 'GM', tz: 'Africa/Banjul', region: 'Africa' },
  { id: 'ge', country: 'Georgia', capital: 'Tbilisi', code: 'GE', tz: 'Asia/Tbilisi', region: 'Asia' },
  { id: 'de', country: 'Germany', capital: 'Berlin', code: 'DE', tz: 'Europe/Berlin', region: 'Europe' },
  { id: 'gh', country: 'Ghana', capital: 'Accra', code: 'GH', tz: 'Africa/Accra', region: 'Africa' },
  { id: 'gr', country: 'Greece', capital: 'Athens', code: 'GR', tz: 'Europe/Athens', region: 'Europe' },
  { id: 'gd', country: 'Grenada', capital: "St. George's", code: 'GD', tz: 'America/Grenada', region: 'Americas' },
  { id: 'gt', country: 'Guatemala', capital: 'Guatemala City', code: 'GT', tz: 'America/Guatemala', region: 'Americas' },
  { id: 'gn', country: 'Guinea', capital: 'Conakry', code: 'GN', tz: 'Africa/Conakry', region: 'Africa' },
  { id: 'gw', country: 'Guinea-Bissau', capital: 'Bissau', code: 'GW', tz: 'Africa/Bissau', region: 'Africa' },
  { id: 'gy', country: 'Guyana', capital: 'Georgetown', code: 'GY', tz: 'America/Guyana', region: 'Americas' },
  { id: 'ht', country: 'Haiti', capital: 'Port-au-Prince', code: 'HT', tz: 'America/Port-au-Prince', region: 'Americas' },
  { id: 'hn', country: 'Honduras', capital: 'Tegucigalpa', code: 'HN', tz: 'America/Tegucigalpa', region: 'Americas' },
  { id: 'hk', country: 'Hong Kong', capital: 'Hong Kong', code: 'HK', tz: 'Asia/Hong_Kong', region: 'Asia' },
  { id: 'hu', country: 'Hungary', capital: 'Budapest', code: 'HU', tz: 'Europe/Budapest', region: 'Europe' },
  { id: 'is', country: 'Iceland', capital: 'Reykjavik', code: 'IS', tz: 'Atlantic/Reykjavik', region: 'Europe' },
  { id: 'in', country: 'India', capital: 'New Delhi / Mumbai', code: 'IN', tz: 'Asia/Kolkata', region: 'Asia' },
  { id: 'id', country: 'Indonesia', capital: 'Jakarta', code: 'ID', tz: 'Asia/Jakarta', region: 'Asia' },
  { id: 'ir', country: 'Iran', capital: 'Tehran', code: 'IR', tz: 'Asia/Tehran', region: 'Asia' },
  { id: 'iq', country: 'Iraq', capital: 'Baghdad', code: 'IQ', tz: 'Asia/Baghdad', region: 'Asia' },
  { id: 'ie', country: 'Ireland', capital: 'Dublin', code: 'IE', tz: 'Europe/Dublin', region: 'Europe' },
  { id: 'il', country: 'Israel', capital: 'Jerusalem / Tel Aviv', code: 'IL', tz: 'Asia/Jerusalem', region: 'Asia' },
  { id: 'it', country: 'Italy', capital: 'Rome', code: 'IT', tz: 'Europe/Rome', region: 'Europe' },
  { id: 'ci', country: 'Ivory Coast', capital: 'Abidjan', code: 'CI', tz: 'Africa/Abidjan', region: 'Africa' },
  { id: 'jm', country: 'Jamaica', capital: 'Kingston', code: 'JM', tz: 'America/Jamaica', region: 'Americas' },
  { id: 'jp', country: 'Japan', capital: 'Tokyo', code: 'JP', tz: 'Asia/Tokyo', region: 'Asia' },
  { id: 'jo', country: 'Jordan', capital: 'Amman', code: 'JO', tz: 'Asia/Amman', region: 'Asia' },
  { id: 'kz', country: 'Kazakhstan', capital: 'Almaty / Astana', code: 'KZ', tz: 'Asia/Almaty', region: 'Asia' },
  { id: 'ke', country: 'Kenya', capital: 'Nairobi', code: 'KE', tz: 'Africa/Nairobi', region: 'Africa' },
  { id: 'ki', country: 'Kiribati', capital: 'Tarawa', code: 'KI', tz: 'Pacific/Tarawa', region: 'Oceania' },
  { id: 'kw', country: 'Kuwait', capital: 'Kuwait City', code: 'KW', tz: 'Asia/Kuwait', region: 'Asia' },
  { id: 'kg', country: 'Kyrgyzstan', capital: 'Bishkek', code: 'KG', tz: 'Asia/Bishkek', region: 'Asia' },
  { id: 'la', country: 'Laos', capital: 'Vientiane', code: 'LA', tz: 'Asia/Vientiane', region: 'Asia' },
  { id: 'lv', country: 'Latvia', capital: 'Riga', code: 'LV', tz: 'Europe/Riga', region: 'Europe' },
  { id: 'lb', country: 'Lebanon', capital: 'Beirut', code: 'LB', tz: 'Asia/Beirut', region: 'Asia' },
  { id: 'ls', country: 'Lesotho', capital: 'Maseru', code: 'LS', tz: 'Africa/Maseru', region: 'Africa' },
  { id: 'lr', country: 'Liberia', capital: 'Monrovia', code: 'LR', tz: 'Africa/Monrovia', region: 'Africa' },
  { id: 'ly', country: 'Libya', capital: 'Tripoli', code: 'LY', tz: 'Africa/Tripoli', region: 'Africa' },
  { id: 'li', country: 'Liechtenstein', capital: 'Vaduz', code: 'LI', tz: 'Europe/Vaduz', region: 'Europe' },
  { id: 'lt', country: 'Lithuania', capital: 'Vilnius', code: 'LT', tz: 'Europe/Vilnius', region: 'Europe' },
  { id: 'lu', country: 'Luxembourg', capital: 'Luxembourg City', code: 'LU', tz: 'Europe/Luxembourg', region: 'Europe' },
  { id: 'mg', country: 'Madagascar', capital: 'Antananarivo', code: 'MG', tz: 'Indian/Antananarivo', region: 'Africa' },
  { id: 'mw', country: 'Malawi', capital: 'Lilongwe', code: 'MW', tz: 'Africa/Blantyre', region: 'Africa' },
  { id: 'my', country: 'Malaysia', capital: 'Kuala Lumpur', code: 'MY', tz: 'Asia/Kuala_Lumpur', region: 'Asia' },
  { id: 'mv', country: 'Maldives', capital: 'Malé', code: 'MV', tz: 'Indian/Maldives', region: 'Asia' },
  { id: 'ml', country: 'Mali', capital: 'Bamako', code: 'ML', tz: 'Africa/Bamako', region: 'Africa' },
  { id: 'mt', country: 'Malta', capital: 'Valletta', code: 'MT', tz: 'Europe/Malta', region: 'Europe' },
  { id: 'mh', country: 'Marshall Islands', capital: 'Majuro', code: 'MH', tz: 'Pacific/Majuro', region: 'Oceania' },
  { id: 'mr', country: 'Mauritania', capital: 'Nouakchott', code: 'MR', tz: 'Africa/Nouakchott', region: 'Africa' },
  { id: 'mu', country: 'Mauritius', capital: 'Port Louis', code: 'MU', tz: 'Indian/Mauritius', region: 'Africa' },
  { id: 'mx', country: 'Mexico', capital: 'Mexico City', code: 'MX', tz: 'America/Mexico_City', region: 'Americas' },
  { id: 'fm', country: 'Micronesia', capital: 'Palikir', code: 'FM', tz: 'Pacific/Pohnpei', region: 'Oceania' },
  { id: 'md', country: 'Moldova', capital: 'Chișinău', code: 'MD', tz: 'Europe/Chisinau', region: 'Europe' },
  { id: 'mc', country: 'Monaco', capital: 'Monaco', code: 'MC', tz: 'Europe/Monaco', region: 'Europe' },
  { id: 'mn', country: 'Mongolia', capital: 'Ulaanbaatar', code: 'MN', tz: 'Asia/Ulaanbaatar', region: 'Asia' },
  { id: 'me', country: 'Montenegro', capital: 'Podgorica', code: 'ME', tz: 'Europe/Podgorica', region: 'Europe' },
  { id: 'ma', country: 'Morocco', capital: 'Rabat / Casablanca', code: 'MA', tz: 'Africa/Casablanca', region: 'Africa' },
  { id: 'mz', country: 'Mozambique', capital: 'Maputo', code: 'MZ', tz: 'Africa/Maputo', region: 'Africa' },
  { id: 'mm', country: 'Myanmar', capital: 'Yangon', code: 'MM', tz: 'Asia/Yangon', region: 'Asia' },
  { id: 'na', country: 'Namibia', capital: 'Windhoek', code: 'NA', tz: 'Africa/Windhoek', region: 'Africa' },
  { id: 'nr', country: 'Nauru', capital: 'Yaren', code: 'NR', tz: 'Pacific/Nauru', region: 'Oceania' },
  { id: 'np', country: 'Nepal', capital: 'Kathmandu', code: 'NP', tz: 'Asia/Kathmandu', region: 'Asia' },
  { id: 'nl', country: 'Netherlands', capital: 'Amsterdam', code: 'NL', tz: 'Europe/Amsterdam', region: 'Europe' },
  { id: 'nz', country: 'New Zealand', capital: 'Auckland / Wellington', code: 'NZ', tz: 'Pacific/Auckland', region: 'Oceania' },
  { id: 'ni', country: 'Nicaragua', capital: 'Managua', code: 'NI', tz: 'America/Managua', region: 'Americas' },
  { id: 'ne', country: 'Niger', capital: 'Niamey', code: 'NE', tz: 'Africa/Niamey', region: 'Africa' },
  { id: 'ng', country: 'Nigeria', capital: 'Lagos / Abuja', code: 'NG', tz: 'Africa/Lagos', region: 'Africa' },
  { id: 'kp', country: 'North Korea', capital: 'Pyongyang', code: 'KP', tz: 'Asia/Pyongyang', region: 'Asia' },
  { id: 'mk', country: 'North Macedonia', capital: 'Skopje', code: 'MK', tz: 'Europe/Skopje', region: 'Europe' },
  { id: 'no', country: 'Norway', capital: 'Oslo', code: 'NO', tz: 'Europe/Oslo', region: 'Europe' },
  { id: 'om', country: 'Oman', capital: 'Muscat', code: 'OM', tz: 'Asia/Muscat', region: 'Asia' },
  { id: 'pk', country: 'Pakistan', capital: 'Karachi / Islamabad', code: 'PK', tz: 'Asia/Karachi', region: 'Asia' },
  { id: 'pw', country: 'Palau', capital: 'Ngerulmud', code: 'PW', tz: 'Pacific/Palau', region: 'Oceania' },
  { id: 'ps', country: 'Palestine', capital: 'Ramallah / Gaza', code: 'PS', tz: 'Asia/Hebron', region: 'Asia' },
  { id: 'pa', country: 'Panama', capital: 'Panama City', code: 'PA', tz: 'America/Panama', region: 'Americas' },
  { id: 'pg', country: 'Papua New Guinea', capital: 'Port Moresby', code: 'PG', tz: 'Pacific/Port_Moresby', region: 'Oceania' },
  { id: 'py', country: 'Paraguay', capital: 'Asunción', code: 'PY', tz: 'America/Asuncion', region: 'Americas' },
  { id: 'pe', country: 'Peru', capital: 'Lima', code: 'PE', tz: 'America/Lima', region: 'Americas' },
  { id: 'ph', country: 'Philippines', capital: 'Manila', code: 'PH', tz: 'Asia/Manila', region: 'Asia' },
  { id: 'pl', country: 'Poland', capital: 'Warsaw', code: 'PL', tz: 'Europe/Warsaw', region: 'Europe' },
  { id: 'pt', country: 'Portugal', capital: 'Lisbon', code: 'PT', tz: 'Europe/Lisbon', region: 'Europe' },
  { id: 'qa', country: 'Qatar', capital: 'Doha', code: 'QA', tz: 'Asia/Qatar', region: 'Asia' },
  { id: 'ro', country: 'Romania', capital: 'Bucharest', code: 'RO', tz: 'Europe/Bucharest', region: 'Europe' },
  { id: 'ru', country: 'Russia', capital: 'Moscow', code: 'RU', tz: 'Europe/Moscow', region: 'Europe' },
  { id: 'rw', country: 'Rwanda', capital: 'Kigali', code: 'RW', tz: 'Africa/Kigali', region: 'Africa' },
  { id: 'kn', country: 'Saint Kitts and Nevis', capital: 'Basseterre', code: 'KN', tz: 'America/St_Kitts', region: 'Americas' },
  { id: 'lc', country: 'Saint Lucia', capital: 'Castries', code: 'LC', tz: 'America/St_Lucia', region: 'Americas' },
  { id: 'vc', country: 'Saint Vincent & Grenadines', capital: 'Kingstown', code: 'VC', tz: 'America/St_Vincent', region: 'Americas' },
  { id: 'ws', country: 'Samoa', capital: 'Apia', code: 'WS', tz: 'Pacific/Apia', region: 'Oceania' },
  { id: 'sm', country: 'San Marino', capital: 'San Marino', code: 'SM', tz: 'Europe/San_Marino', region: 'Europe' },
  { id: 'st', country: 'Sao Tome and Principe', capital: 'São Tomé', code: 'ST', tz: 'Africa/Sao_Tome', region: 'Africa' },
  { id: 'sa', country: 'Saudi Arabia', capital: 'Riyadh', code: 'SA', tz: 'Asia/Riyadh', region: 'Asia' },
  { id: 'sn', country: 'Senegal', capital: 'Dakar', code: 'SN', tz: 'Africa/Dakar', region: 'Africa' },
  { id: 'rs', country: 'Serbia', capital: 'Belgrade', code: 'RS', tz: 'Europe/Belgrade', region: 'Europe' },
  { id: 'sc', country: 'Seychelles', capital: 'Victoria', code: 'SC', tz: 'Indian/Mahe', region: 'Africa' },
  { id: 'sl', country: 'Sierra Leone', capital: 'Freetown', code: 'SL', tz: 'Africa/Freetown', region: 'Africa' },
  { id: 'sg', country: 'Singapore', capital: 'Singapore', code: 'SG', tz: 'Asia/Singapore', region: 'Asia' },
  { id: 'sk', country: 'Slovakia', capital: 'Bratislava', code: 'SK', tz: 'Europe/Bratislava', region: 'Europe' },
  { id: 'si', country: 'Slovenia', capital: 'Ljubljana', code: 'SI', tz: 'Europe/Ljubljana', region: 'Europe' },
  { id: 'sb', country: 'Solomon Islands', capital: 'Honiara', code: 'SB', tz: 'Pacific/Guadalcanal', region: 'Oceania' },
  { id: 'so', country: 'Somalia', capital: 'Mogadishu', code: 'SO', tz: 'Africa/Mogadishu', region: 'Africa' },
  { id: 'za', country: 'South Africa', capital: 'Johannesburg / Cape Town', code: 'ZA', tz: 'Africa/Johannesburg', region: 'Africa' },
  { id: 'kr', country: 'South Korea', capital: 'Seoul', code: 'KR', tz: 'Asia/Seoul', region: 'Asia' },
  { id: 'ss', country: 'South Sudan', capital: 'Juba', code: 'SS', tz: 'Africa/Juba', region: 'Africa' },
  { id: 'es', country: 'Spain', capital: 'Madrid', code: 'ES', tz: 'Europe/Madrid', region: 'Europe' },
  { id: 'lk', country: 'Sri Lanka', capital: 'Colombo', code: 'LK', tz: 'Asia/Colombo', region: 'Asia' },
  { id: 'sd', country: 'Sudan', capital: 'Khartoum', code: 'SD', tz: 'Africa/Khartoum', region: 'Africa' },
  { id: 'sr', country: 'Suriname', capital: 'Paramaribo', code: 'SR', tz: 'America/Paramaribo', region: 'Americas' },
  { id: 'se', country: 'Sweden', capital: 'Stockholm', code: 'SE', tz: 'Europe/Stockholm', region: 'Europe' },
  { id: 'ch', country: 'Switzerland', capital: 'Zurich / Bern', code: 'CH', tz: 'Europe/Zurich', region: 'Europe' },
  { id: 'sy', country: 'Syria', capital: 'Damascus', code: 'SY', tz: 'Asia/Damascus', region: 'Asia' },
  { id: 'tw', country: 'Taiwan', capital: 'Taipei', code: 'TW', tz: 'Asia/Taipei', region: 'Asia' },
  { id: 'tj', country: 'Tajikistan', capital: 'Dushanbe', code: 'TJ', tz: 'Asia/Dushanbe', region: 'Asia' },
  { id: 'tz', country: 'Tanzania', capital: 'Dar es Salaam', code: 'TZ', tz: 'Africa/Dar_es_Salaam', region: 'Africa' },
  { id: 'th', country: 'Thailand', capital: 'Bangkok', code: 'TH', tz: 'Asia/Bangkok', region: 'Asia' },
  { id: 'tl', country: 'Timor-Leste', capital: 'Dili', code: 'TL', tz: 'Asia/Dili', region: 'Asia' },
  { id: 'tg', country: 'Togo', capital: 'Lomé', code: 'TG', tz: 'Africa/Lome', region: 'Africa' },
  { id: 'to', country: 'Tonga', capital: "Nuku'alofa", code: 'TO', tz: 'Pacific/Tongatapu', region: 'Oceania' },
  { id: 'tt', country: 'Trinidad and Tobago', capital: 'Port of Spain', code: 'TT', tz: 'America/Port_of_Spain', region: 'Americas' },
  { id: 'tn', country: 'Tunisia', capital: 'Tunis', code: 'TN', tz: 'Africa/Tunis', region: 'Africa' },
  { id: 'tr', country: 'Turkey', capital: 'Istanbul / Ankara', code: 'TR', tz: 'Europe/Istanbul', region: 'Europe' },
  { id: 'tm', country: 'Turkmenistan', capital: 'Ashgabat', code: 'TM', tz: 'Asia/Ashgabat', region: 'Asia' },
  { id: 'tv', country: 'Tuvalu', capital: 'Funafuti', code: 'TV', tz: 'Pacific/Funafuti', region: 'Oceania' },
  { id: 'ug', country: 'Uganda', capital: 'Kampala', code: 'UG', tz: 'Africa/Kampala', region: 'Africa' },
  { id: 'ua', country: 'Ukraine', capital: 'Kyiv', code: 'UA', tz: 'Europe/Kyiv', region: 'Europe' },
  { id: 'ae', country: 'United Arab Emirates', capital: 'Dubai / Abu Dhabi', code: 'AE', tz: 'Asia/Dubai', region: 'Asia' },
  { id: 'gb', country: 'United Kingdom', capital: 'London', code: 'GB', tz: 'Europe/London', region: 'Europe' },
  { id: 'us-ny', country: 'United States (New York)', capital: 'New York / Washington DC', code: 'US', tz: 'America/New_York', region: 'Americas' },
  { id: 'us-chi', country: 'United States (Chicago)', capital: 'Chicago / Dallas', code: 'US', tz: 'America/Chicago', region: 'Americas' },
  { id: 'us-la', country: 'United States (Los Angeles)', capital: 'Los Angeles / SF', code: 'US', tz: 'America/Los_Angeles', region: 'Americas' },
  { id: 'uy', country: 'Uruguay', capital: 'Montevideo', code: 'UY', tz: 'America/Montevideo', region: 'Americas' },
  { id: 'uz', country: 'Uzbekistan', capital: 'Tashkent', code: 'UZ', tz: 'Asia/Tashkent', region: 'Asia' },
  { id: 'vu', country: 'Vanuatu', capital: 'Port Vila', code: 'VU', tz: 'Pacific/Efate', region: 'Oceania' },
  { id: 'va', country: 'Vatican City', capital: 'Vatican City', code: 'VA', tz: 'Europe/Vatican', region: 'Europe' },
  { id: 've', country: 'Venezuela', capital: 'Caracas', code: 'VE', tz: 'America/Caracas', region: 'Americas' },
  { id: 'vn', country: 'Vietnam', capital: 'Hanoi / Ho Chi Minh City', code: 'VN', tz: 'Asia/Ho_Chi_Minh', region: 'Asia' },
  { id: 'ye', country: 'Yemen', capital: "Sana'a", code: 'YE', tz: 'Asia/Aden', region: 'Asia' },
  { id: 'zm', country: 'Zambia', capital: 'Lusaka', code: 'ZM', tz: 'Africa/Lusaka', region: 'Africa' },
  { id: 'zw', country: 'Zimbabwe', capital: 'Harare', code: 'ZW', tz: 'Africa/Harare', region: 'Africa' },
];

// Cached Intl.DateTimeFormat instances for zero-jank 1-second ticking across all ~200 countries
const fmtCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(key: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  let fmt = fmtCache.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', options);
    fmtCache.set(key, fmt);
  }
  return fmt;
}

export function formatTimeZoneSnapshot(
  date: Date,
  timeZone: string,
  use24h = false,
  includeSeconds = true
): { time: string; day: string; tzShort: string; hour24: number } {
  try {
    const timeKey = `t:${timeZone}:${use24h ? 24 : 12}:${includeSeconds ? 's' : 'm'}`;
    const time = getFormatter(timeKey, {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      ...(includeSeconds ? { second: '2-digit' } : {}),
      hour12: !use24h,
    }).format(date);

    const dayKey = `d:${timeZone}`;
    const day = getFormatter(dayKey, {
      timeZone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(date);

    const tzKey = `z:${timeZone}`;
    const tzShort =
      getFormatter(tzKey, {
        timeZone,
        timeZoneName: 'short',
      })
        .formatToParts(date)
        .find((p) => p.type === 'timeZoneName')?.value || timeZone;

    const hrKey = `h:${timeZone}`;
    const rawHr = Number(
      getFormatter(hrKey, {
        timeZone,
        hour: '2-digit',
        hour12: false,
      })
        .formatToParts(date)
        .find((p) => p.type === 'hour')?.value ?? '0'
    );
    const hour24 = rawHr === 24 ? 0 : rawHr;

    return { time, day, tzShort, hour24 };
  } catch {
    return {
      time: date.toISOString().slice(11, includeSeconds ? 19 : 16),
      day: date.toUTCString().slice(0, 11),
      tzShort: 'UTC',
      hour24: date.getUTCHours(),
    };
  }
}
