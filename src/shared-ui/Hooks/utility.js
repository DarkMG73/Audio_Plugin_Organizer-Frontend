import topicOptions from '../data/topicOptions';

/// Add hyphens /////////////////////////////
export function hyphenate(string, indexBreakPoint, separator) {
  const firstHalf = string.substring(0, indexBreakPoint);
  const secondHalf = string.substring(indexBreakPoint, string.length);

  return firstHalf + separator + secondHalf;
}

/// Turn numbers to text number names /////////////////////////////
export function numberToText(number) {
  const ones = [
    '',
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
    'eleven',
    'twelve',
    'thirteen',
    'fourteen',
    'fifteen',
    'sixteen',
    'seventeen',
    'eighteen',
    'nineteen',
  ];
  const tens = [
    '',
    '',
    'twenty',
    'thirty',
    'fourty',
    'fifty',
    'sixty',
    'seventy',
    'eighty',
    'ninety',
  ];

  if (number < 20) return ones[number];
}

/// Check URL Validity /////////////////////////////
export function isValidHttpUrl(string) {
  let url;

  try {
    url = new URL(string);
  } catch (_) {
    return false;
  }

  return url.protocol === 'http:' || url.protocol === 'https:';
}

export function preferHttpsUrl(string) {
  if (!isValidHttpUrl(string)) return string;
  try {
    const url = new URL(string);
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
      return url.toString();
    }
  } catch (_) {}
  return string;
}

/// Refresh Tokens /////////////////////////////
export const refreshTokenSetup = (res) => {
  // Timing to renew access token
  let refreshTiming = (res.tokenObj.expires_in || 3600 - 5 * 60) * 1000;

  const refreshToken = async () => {
    const newAuthRes = await res.reloadAuthResponse();
    refreshTiming = (newAuthRes.expires_in || 3600 - 5 * 60) * 1000;

    // saveUserToken(newAuthRes.access_token);  <-- save new token
    localStorage.setItem('authToken', newAuthRes.id_token);

    // Setup the other timer after the first one
    setTimeout(refreshToken, refreshTiming);
  };

  // Setup first refresh timer
  setTimeout(refreshToken, refreshTiming);
};

/// Escape HTML Stings /////////////////////////////
export function escapeHtml(string) {
  var entityMap = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '/': '&#x2F;',
    '`': '&#x60;',
    '=': '&#x3D;',
  };

  return String(string).replace(/[&<>"'`=\/]/g, function (s) {
    return entityMap[s];
  });
}

/// Turn an Array into key-value pairs /////////////////////////////
const createKeyValueObjectsArray = (formOutputArray) => {
  const outputArray = [];
  const categoryTitles = formOutputArray[0];
  formOutputArray.forEach((row) => {
    const assembledRow = {};
    row.forEach((value, i) => {
      assembledRow[categoryTitles[i].trim()] = value.trim();
    });
    outputArray.push(assembledRow);
  });
  outputArray.shift();
  return outputArray;
};

/// Groom form output data /////////////////////////////
export const groomFormOutput = (formOutputArray, passFormInputData) => {
  const pairedObjectsArray = formOutputArray;
  const duplicateFunctionOptions = [];
  // The _id field must remain to allow the ID to be passed on DB item updates.
  const idData = {
    title: 'Tool ID',
    name: 'id',
    type: 'textarea',
    options: [],
    required: 'false',
    preFilledData: '',
  };

  const dbIdData = {
    title: 'Database ID',
    name: '_id',
    type: 'textarea',
    options: [],
    required: 'false',
    preFilledData: '',
  };

  const formInputData = [...passFormInputData, idData, dbIdData];
  const outputArray = [];
  pairedObjectsArray.forEach((row) => {
    const rowGroup = [];
    let assembledRow = {};

    formInputData.forEach((inputData, i) => {
      assembledRow = { ...inputData };

      if (
        row.hasOwnProperty(inputData.name) &&
        row[inputData.name]?.constructor === Boolean
      ) {
        if (row[inputData.name] == false) assembledRow.preFilledData = 'false';
        if (row[inputData.name] == true) assembledRow.preFilledData = 'true';
      } else if (inputData.name === 'functions') {
        // See if row[inputData.name], which is an array, has an item that is equal to any of the set options. To do this, we need to compare the option item after the tilde ( ~) )

        //  loop through row[inputData.name]
        const groomedFunctionsOptions = row[inputData.name].map(
          (rowFunctionOption) => {
            // loop through all of the function options
            for (const functionOption of inputData.options) {
              // break each function option down into part after the tilde (~)
              let optionGroup = 'User Added';
              let functionOptionName = functionOption;

              if (functionOption.includes('~')) {
                [optionGroup, functionOptionName] = functionOption.split('~');
                optionGroup = optionGroup.trim();
                functionOptionName = functionOptionName.trim();
              }

              // compare the this with the row variable
              // if they match, push the prefilled data array variable with the information plus the group info preceding it.

              if (rowFunctionOption === functionOptionName) {
                return optionGroup + ' ~ ' + functionOptionName;
              }
              // if they do not match, let pass to next in loop
            }

            // if at the end of the loop nothing matches, just assign the "User ~ " group and the info an array and assign that to the prefilled array.

            assembledRow.options.push('User Added ~ ' + rowFunctionOption);

            return 'User Added' + ' ~ ' + rowFunctionOption;
          },
        );

        assembledRow.preFilledData = groomedFunctionsOptions;

        const removeUngroomedOptions = [...assembledRow.options];

        // Groom user added options
        removeUngroomedOptions.forEach((optionToRemove) => {
          if (optionToRemove && !optionToRemove.includes('~')) {
            if (duplicateFunctionOptions.includes(optionToRemove.trim())) {
              assembledRow.options.splice(
                assembledRow.options.indexOf(optionToRemove),
                1,
              );
            } else {
              assembledRow.options[
                assembledRow.options.indexOf(optionToRemove)
              ] = 'User Added' + ' ~ ' + optionToRemove;
            }
          } else {
            let [optionGroup, optionName] = optionToRemove.split('~');
            optionGroup = optionGroup.trim();
            optionName = optionName.trim();

            if (duplicateFunctionOptions.includes(optionName)) {
              assembledRow.options.splice(
                assembledRow.options.indexOf(
                  'User Added' + ' ~ ' + optionToRemove,
                ),
                1,
              );
            }
          }
        });

        const tempAssembledRowOptions = [...assembledRow.options];
        tempAssembledRowOptions.forEach((optionOne) => {
          // Separate the first options
          let [optionOneGroup, optionOneName] = optionOne.split('~');
          optionOneGroup = optionOneGroup.trim();
          optionOneName = optionOneName.trim();
          // Remove any blanks
          if (optionOneName === '' || optionOneName === ' ') {
            assembledRow.options.splice(
              assembledRow.options.indexOf(optionOne),
              1,
            );
            return;
          }
          // Loop through assembledRow.options and remove any user-added duplicates
          if (optionOneGroup === 'User Added') {
            let foundCount = 0;
            assembledRow.options.forEach((rowOption) => {
              let [rowOptionGroup, rowOptionName] = rowOption.split('~');
              rowOptionGroup = rowOptionGroup.trim();
              rowOptionName = rowOptionName.trim();

              if (optionOneName === rowOptionName) {
                foundCount++;
                if (foundCount > 1) {
                  assembledRow.options.splice(
                    assembledRow.options.indexOf(optionOne),
                    1,
                  );
                }
              }
            });
          }
        });
      } else {
        assembledRow.preFilledData = row[inputData.name]
          ? row[inputData.name]
          : '';
      }

      rowGroup.push(assembledRow);
    });

    outputArray.push(rowGroup);
  });
  return outputArray;
};

/// Convert string to title case /////////////////////////////
export const toTitleCase = (str, spaceAtCamelCase = false) => {
  if (spaceAtCamelCase) {
    str = [...str].map((character) => {
      if (!isNaN(character * 1) && character == character.toUpperCase()) {
        return '-' + character;
      }

      return character;
    });
  }
  if (str.constructor === Array) str = str.join('');
  return str.replace(/\w\S*/g, function (txt) {
    return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
  });
};

/// Grab all options from the functions property /////////////
export const getAllFunctionOptions = (toolsMetaData) => {
  const output = [...topicOptions.functions];
  if (toolsMetaData.hasOwnProperty('functions')) {
    const addedFunctions = [...toolsMetaData.functions];
    const stockFunctions = [...topicOptions.functions];

    for (const functionOption of stockFunctions) {
      // break each function option down into part after the tilde (~)

      if (functionOption.includes('~')) {
        let [optionGroup, functionOptionName] = functionOption.split('~');
        optionGroup = optionGroup.trim();
        functionOptionName = functionOptionName.trim();

        if (addedFunctions.includes(functionOptionName))
          addedFunctions.splice(addedFunctions.indexOf(functionOptionName), 1);
      }
    }
    addedFunctions.forEach((addedFunction) =>
      output.push('User Added' + ' ~ ' + addedFunction),
    );
  }
  return output;
};

export const dateAIsLaterThanB = (d1, d2) => {
  const date1 = new Date(d1).getTime();
  const date2 = new Date(d2).getTime();

  if (date1 < date2) {
    return false;
  } else if (date1 > date2) {
    return true;
  } else {
    return false;
  }
};

const versionNumberParts = (value) =>
  String(value ?? '')
    .trim()
    .replace(/^v/i, '')
    .split('.')
    .map((part) => {
      const numeric = Number.parseInt(part, 10);
      return Number.isNaN(numeric) ? 0 : numeric;
    });

export const compareAppVersions = (a, b) => {
  const left = versionNumberParts(a);
  const right = versionNumberParts(b);
  const length = Math.max(left.length, right.length);

  for (let i = 0; i < length; i += 1) {
    const x = left[i] ?? 0;
    const y = right[i] ?? 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
};

export const isNewerAppVersion = (candidate, current) =>
  compareAppVersions(candidate, current) > 0;

export const hasValidReleaseDate = (value) => {
  if (value == null || String(value).trim() === '') return false;
  return !Number.isNaN(new Date(value).getTime());
};

export const releaseDateHasArrived = (releaseDate) => {
  if (!hasValidReleaseDate(releaseDate)) return true;
  return Date.now() >= new Date(releaseDate).getTime();
};

const ISO_DATETIME_PREFIX = /^\d{4}-\d{2}-\d{2}T/;

const padDatePart = (value) => String(value).padStart(2, '0');

export const formatReleaseDateDisplay = (value) => {
  if (value == null) return '';
  const str = String(value);
  if (str.trim() === '') return '';
  if (ISO_DATETIME_PREFIX.test(str) && !Number.isNaN(Date.parse(str))) {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(str));
  }
  return str;
};

const DATETIME_LOCAL_PARTS = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

export const datetimeLocalToUtcIso = (localValue) => {
  if (localValue == null) return '';
  const str = String(localValue).trim();
  if (str === '') return '';
  const parts = str.match(DATETIME_LOCAL_PARTS);
  if (!parts) return '';
  const parsed = new Date(
    Number(parts[1]),
    Number(parts[2]) - 1,
    Number(parts[3]),
    Number(parts[4]),
    Number(parts[5]),
  );
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString();
};

export const utcIsoToDatetimeLocal = (iso) => {
  if (iso == null) return '';
  const str = String(iso).trim();
  if (str === '') return '';
  if (!ISO_DATETIME_PREFIX.test(str) || Number.isNaN(Date.parse(str))) return '';
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return '';
  return (
    parsed.getFullYear() +
    '-' +
    padDatePart(parsed.getMonth() + 1) +
    '-' +
    padDatePart(parsed.getDate()) +
    'T' +
    padDatePart(parsed.getHours()) +
    ':' +
    padDatePart(parsed.getMinutes())
  );
};
