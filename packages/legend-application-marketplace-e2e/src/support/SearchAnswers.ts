/**
 * Copyright (c) 2026-present, Goldman Sachs
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/** How many DataSpaces every DataSpaces search finds, whatever the query or filters. */
export const DATA_SPACE_SEARCH_TOTAL_COUNT = 60;

const DATA_SPACE_SEARCH_PAGE_SIZE = 12;

export const DATA_SPACE_SEARCH_PAGE_COUNT =
  DATA_SPACE_SEARCH_TOTAL_COUNT / DATA_SPACE_SEARCH_PAGE_SIZE;

const DATA_SPACE_GROUP_ID = 'com.example.dataspaces';
const DATA_SPACE_ARTIFACT_ID = 'example-dataspaces';
const DATA_SPACE_VERSION_ID = '1.0.0';
const DATA_SPACE_PACKAGE = 'example::dataspaces';

export const getExampleDataSpaceTitle = (index: number): string =>
  `Example DataSpace ${index}`;

/**
 * The first page of a DataSpaces search: legacy DataSpaces from both sources
 * with a small taxonomy, and more pages to come.
 */
export const DATA_SPACE_SEARCH_RESPONSE = {
  results: Array.from({ length: DATA_SPACE_SEARCH_PAGE_SIZE }, (_, offset) => {
    const index = offset + 1;
    return {
      dataProductTitle: getExampleDataSpaceTitle(index),
      dataProductDescription: `Example DataSpace number ${index}`,
      tags1: [],
      tags2: [],
      tag_score: 0,
      similarity: 0,
      dataProductSource: index % 2 === 0 ? 'Internal' : 'External',
      dataProductDetails: {
        _type: 'legacy',
        groupId: DATA_SPACE_GROUP_ID,
        artifactId: DATA_SPACE_ARTIFACT_ID,
        versionId: DATA_SPACE_VERSION_ID,
        path: `${DATA_SPACE_PACKAGE}::DataSpace${index}`,
      },
    };
  }),
  metadata: {
    total_count: DATA_SPACE_SEARCH_TOTAL_COUNT,
    num_pages: DATA_SPACE_SEARCH_PAGE_COUNT,
    page_size: DATA_SPACE_SEARCH_PAGE_SIZE,
    page_number: 1,
    next_page_number: 2,
    prev_page_number: null,
    lakehouse_count: 0,
    legacy_count: DATA_SPACE_SEARCH_TOTAL_COUNT,
    external_source_count: DATA_SPACE_SEARCH_TOTAL_COUNT / 2,
    internal_source_count: DATA_SPACE_SEARCH_TOTAL_COUNT / 2,
  },
  filters_metadata: {
    taxonomy_tree: [
      {
        id: 'referenceData',
        label: 'Reference Data',
        count: DATA_SPACE_SEARCH_TOTAL_COUNT,
        children: [
          {
            id: 'referenceData::pricing',
            label: 'Pricing',
            count: DATA_SPACE_SEARCH_TOTAL_COUNT,
            children: [],
          },
        ],
      },
    ],
  },
  as_of_time: '2026-01-01T00:00:00.000Z',
};

/** The DataSpace the depot returns for every search result, to fill its card. */
export const DATA_SPACE_ENTITY = {
  path: `${DATA_SPACE_PACKAGE}::DataSpace1`,
  classifierPath: 'meta::pure::metamodel::dataSpace::DataSpace',
  content: {
    _type: 'dataSpace',
    package: DATA_SPACE_PACKAGE,
    name: 'DataSpace1',
    title: getExampleDataSpaceTitle(1),
    executionContexts: [],
    defaultExecutionContext: '',
  },
};
