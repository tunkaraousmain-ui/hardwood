import type { RngFn } from './rng';
import { pick, randInt } from './rng';

const FIRST_NAMES_MALE = ['Marcus', 'Jalen', 'DeShawn', 'Tyler', 'Isaiah', 'Andre', 'Chris', 'Malik', 'Trey', 'Xavier', 'Elijah', 'Cameron', 'Devon', 'Jordan', 'Bryce', 'Kobe', 'Amir', 'Zion', 'Caleb', 'Jaylen'];
const FIRST_NAMES_FEMALE = ['Jasmine', 'Aaliyah', 'Maya', 'Destiny', 'Alexis', 'Jada', 'Kayla', 'Brianna', 'Zoe', 'Nia', 'Skylar', 'Morgan', 'Taylor', 'Sydney', 'Amara', 'Diamond', 'Kennedy', 'Paige', 'Reagan', 'Simone'];
const LAST_NAMES = ['Johnson', 'Williams', 'Brown', 'Davis', 'Miller', 'Wilson', 'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin', 'Thompson', 'Robinson', 'Clark', 'Rodriguez', 'Lewis', 'Walker', 'Young', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Green', 'Adams', 'Baker', 'Nelson', 'Carter'];

const HOMETOWNS_USA = ['Baltimore, MD', 'Compton, CA', 'Chicago, IL', 'Brooklyn, NY', 'Houston, TX', 'Atlanta, GA', 'Detroit, MI', 'Memphis, TN', 'Philadelphia, PA', 'Oakland, CA', 'New Orleans, LA', 'Cleveland, OH', 'St. Louis, MO', 'Newark, NJ', 'Milwaukee, WI'];

export interface CountryOption {
  country: string;
  hometowns: string[];
  firstNamesMale: string[];
  firstNamesFemale: string[];
  lastNames: string[];
}

export const INTERNATIONAL_COUNTRIES: CountryOption[] = [
  { country: 'Serbia', hometowns: ['Belgrade', 'Novi Sad', 'Niš'], firstNamesMale: ['Nikola', 'Luka', 'Miloš', 'Aleksandar', 'Bogdan'], firstNamesFemale: ['Jovana', 'Ana', 'Milica', 'Teodora'], lastNames: ['Jokić', 'Marković', 'Petrović', 'Stojanović', 'Nikolić'] },
  { country: 'France', hometowns: ['Paris', 'Marseille', 'Lyon'], firstNamesMale: ['Victor', 'Théo', 'Killian', 'Mathis'], firstNamesFemale: ['Camille', 'Manon', 'Léa'], lastNames: ['Dubois', 'Moreau', 'Fournier', 'Girard'] },
  { country: 'Lithuania', hometowns: ['Vilnius', 'Kaunas'], firstNamesMale: ['Domantas', 'Jonas', 'Mindaugas'], firstNamesFemale: ['Rūta', 'Gabija'], lastNames: ['Sabonis', 'Kazlauskas', 'Petrauskas'] },
  { country: 'Nigeria', hometowns: ['Lagos', 'Abuja'], firstNamesMale: ['Chidi', 'Emeka', 'Obinna', 'Kelechi'], firstNamesFemale: ['Amara', 'Ngozi', 'Chioma'], lastNames: ['Okafor', 'Adeyemi', 'Eze', 'Okonkwo'] },
  { country: 'Australia', hometowns: ['Melbourne', 'Sydney', 'Perth'], firstNamesMale: ['Jack', 'Liam', 'Ben', 'Josh'], firstNamesFemale: ['Ella', 'Chloe', 'Zoe'], lastNames: ['Mills', 'Baynes', 'Walker', 'Green'] },
  { country: 'Spain', hometowns: ['Madrid', 'Barcelona', 'Valencia'], firstNamesMale: ['Pau', 'Marc', 'Santi', 'Álvaro'], firstNamesFemale: ['Lucía', 'Marta', 'Paula'], lastNames: ['Gasol', 'Fernández', 'Hernández', 'López'] },
  { country: 'Canada', hometowns: ['Toronto', 'Montreal', 'Vancouver'], firstNamesMale: ['Shai', 'Andrew', 'Dillon', 'RJ'], firstNamesFemale: ['Kia', 'Bridget', 'Natalie'], lastNames: ['Gilgeous', 'Wiggins', 'Brooks', 'Murray'] },
];

const SCHOOL_PREFIXES = ['Roosevelt', 'Lincoln', 'Jefferson', 'Kennedy', 'Washington', 'Madison', 'Central', 'Eastside', 'Westbrook', 'Riverside', 'Northgate', 'Southridge', 'Franklin', 'Hamilton', 'Monroe'];
const SCHOOL_SUFFIXES = ['High School', 'Prep', 'Academy'];
const MASCOTS = ['Hawks', 'Wolves', 'Tigers', 'Eagles', 'Cougars', 'Bulldogs', 'Panthers', 'Wildcats', 'Bears', 'Falcons', 'Rams', 'Lions', 'Titans', 'Warriors', 'Comets', 'Raptors', 'Knights', 'Vipers', 'Stallions', 'Storm'];
const CITIES = ['Ashford', 'Brookfield', 'Cedar Falls', 'Dunmore', 'Elmhurst', 'Fairview', 'Glendale', 'Harborview', 'Ironwood', 'Junction City', 'Kingsley', 'Lakeside', 'Millbrook', 'Norwood', 'Oakhaven', 'Pinecrest', 'Queensbridge', 'Ridgeway', 'Sterling', 'Thornton'];

export function randomAthleteName(rng: RngFn, gender: 'male' | 'female', country: CountryOption | null): { firstName: string; lastName: string } {
  const firstPool = country ? (gender === 'male' ? country.firstNamesMale : country.firstNamesFemale) : (gender === 'male' ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE);
  const lastPool = country ? country.lastNames : LAST_NAMES;
  return { firstName: pick(rng, firstPool), lastName: pick(rng, lastPool) };
}

export function randomUsaHometown(rng: RngFn): string {
  return pick(rng, HOMETOWNS_USA);
}

export function randomSchoolName(rng: RngFn): string {
  return `${pick(rng, SCHOOL_PREFIXES)} ${pick(rng, SCHOOL_SUFFIXES)}`;
}

export function randomMascot(rng: RngFn): string {
  return pick(rng, MASCOTS);
}

export function randomCity(rng: RngFn): string {
  return pick(rng, CITIES);
}

export function randomCoachName(rng: RngFn): string {
  const { firstName, lastName } = randomAthleteName(rng, 'male', null);
  return `Coach ${lastName.length > firstName.length ? lastName : firstName}`;
}

export function usedNamePool(rng: RngFn, count: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) out.push(`${randomCity(rng)} ${randomMascot(rng)}`);
  return out;
}

export function randomJerseyNumber(rng: RngFn): number {
  return randInt(rng, 0, 55);
}
