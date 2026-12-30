import { AUTHOR, LICENCE, REPOSITORY_URL, SHOWS_CLOUDS } from '../config';
import { type MessageKey, t } from '../i18n';
import { createDescriptions, createLink, type Link } from './aboutList';
import { createElement } from './dom';
import { createSection } from './page';

interface Credit {
  subject: MessageKey;
  sources: Link[];
  note?: string;
  licences?: Link[];
}

/** Wording required by the licence of this data, which must not be translated. */
const COPERNICUS_TERRAIN_NOTICE =
  'Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH ' +
  '2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.';

/** Describes who made what the site shows, and how to take part in it. */
export function describeCredits(): HTMLElement[] {
  return [
    createSection(t('about.credits'), [listCredits()]),
    createSection(t('about.brandsTitle'), [createElement('p', 'about-text', t('about.brands'))]),
    createSection(t('about.contribute'), describeContribution()),
  ];
}

function describeContribution(): HTMLElement[] {
  const text = createElement('p', 'about-text', `${t('about.contributeText')} `);
  text.append(createLink({ text: t('about.repository'), url: REPOSITORY_URL }));
  const licence = createElement('p', 'about-text', `${t('about.projectLicence')} ${t('about.licence')} `);
  licence.append(createLink(LICENCE));
  return [text, licence];
}

function listCredits(): HTMLElement {
  const credits: Credit[] = [
    {
      subject: 'about.terrain',
      sources: [
        { text: 'Mapterhorn', url: 'https://mapterhorn.com' },
        { text: t('about.terrainSources'), url: 'https://mapterhorn.com/attribution' },
      ],
      note: COPERNICUS_TERRAIN_NOTICE,
    },
    {
      subject: 'about.photosOfFrance',
      sources: [
        {
          text: 'IGN, BD ORTHO',
          url: 'https://cartes.gouv.fr/rechercher-une-donnee/dataset/IGNF_BD-ORTHO',
        },
      ],
      licences: [
        {
          text: 'Licence Ouverte 2.0',
          url: 'https://github.com/etalab/licence-ouverte/blob/master/LO.md',
        },
      ],
    },
    {
      subject: 'about.photosOfSwitzerland',
      sources: [
        {
          text: '© swisstopo, SWISSIMAGE',
          url: 'https://www.swisstopo.admin.ch/en/orthoimage-swissimage-10',
        },
      ],
      licences: [{ text: t('about.openData'), url: 'https://mapterhorn.com/attribution' }],
    },
    {
      subject: 'about.worldImages',
      sources: [
        { text: 'Copernicus Sentinel-2', url: 'https://www.copernicus.eu/en' },
        {
          text: 'NASA Blue Marble',
          url: 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/',
        },
      ],
      note: t('about.worldImagesNote'),
    },
    {
      subject: 'about.places',
      sources: [
        { text: 'OpenFreeMap', url: 'https://openfreemap.org' },
        { text: '© OpenMapTiles', url: 'https://openmaptiles.org' },
        { text: '© OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' },
      ],
      licences: [{ text: 'ODbL', url: 'https://opendatacommons.org/licenses/odbl/' }],
    },
    {
      subject: 'about.flyingSites',
      sources: [
        {
          text: 'FFVL, terrains de pratique',
          url: 'https://www.data.gouv.fr/datasets/terrains-de-pratique-de-la-ffvl-federation-francaise-de-vol-libre',
        },
      ],
      licences: [
        {
          text: 'Licence Ouverte 2.0',
          url: 'https://github.com/etalab/licence-ouverte/blob/master/LO.md',
        },
      ],
    },
    ...(SHOWS_CLOUDS ? [WEATHER_CREDIT] : []),
    {
      subject: 'about.globe',
      sources: [{ text: 'CesiumJS', url: 'https://cesium.com/platform/cesiumjs/' }],
      licences: [
        { text: 'Apache 2.0', url: 'https://github.com/CesiumGS/cesium/blob/main/LICENSE.md' },
      ],
    },
    {
      subject: 'about.imageDecoding',
      sources: [
        { text: 'jSquash', url: 'https://github.com/jamsinclair/jSquash' },
        { text: 'libwebp', url: 'https://github.com/webmproject/libwebp' },
      ],
      licences: [
        { text: 'Apache 2.0', url: 'https://www.apache.org/licenses/LICENSE-2.0' },
        { text: 'BSD', url: 'https://github.com/webmproject/libwebp/blob/main/COPYING' },
      ],
    },
    {
      subject: 'about.videoEncoding',
      sources: [
        { text: 'h264-mp4-encoder', url: 'https://github.com/TrevorSundberg/h264-mp4-encoder' },
        { text: 'minih264', url: 'https://github.com/lieff/minih264' },
      ],
      licences: [
        {
          text: 'MIT',
          url: 'https://github.com/TrevorSundberg/h264-mp4-encoder/blob/master/LICENSE.md',
        },
      ],
    },
    { subject: 'about.ownWork', sources: [], note: t('about.ownWorkNote') },
  ];
  return createDescriptions([
    [t('about.author'), [createLink(AUTHOR)]],
    ...credits.map((credit): [string, (Node | string)[]] => [t(credit.subject), describeCredit(credit)]),
  ]);
}

const WEATHER_CREDIT: Credit = {
  subject: 'about.weatherData',
  sources: [{ text: 'Weather data by Open-Meteo.com', url: 'https://open-meteo.com/' }],
  licences: [{ text: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }],
};

function describeCredit({ sources, note, licences }: Credit): (Node | string)[] {
  const lines = createLinks(sources);
  if (licences) {
    const line = createElement('span', 'about-note');
    line.append(`${t('about.licence')} `, ...createLinks(licences));
    lines.push(line);
  }
  if (note) {
    lines.push(createElement('span', 'about-note', note));
  }
  return lines;
}

function createLinks(links: readonly Link[]): (Node | string)[] {
  return links.flatMap((link, i) => [...(i > 0 ? [', '] : []), createLink(link)]);
}
