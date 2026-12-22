export const VERSION_TOKEN = '{version}';

const tokenPattern = () => /\{version\}/gi;

const escapeRegExp = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const versionOccurrencePattern = (version) =>
  new RegExp(`(?<![0-9])${escapeRegExp(version)}(?![0-9])`, 'g');

const dottedVersionInText = () => /(?<![0-9])\d+(?:\.\d+)+(?![0-9])/g;

export const toMessageTemplate = (message, versions) => {
  if (message == null) return '';
  const result = String(message);
  if (!result) return '';
  if (/\{version\}/i.test(result)) {
    return result.replace(tokenPattern(), VERSION_TOKEN);
  }
  const candidates = [
    ...new Set((versions || []).filter((value) => value != null && value !== '')),
  ].sort((a, b) => String(b).length - String(a).length);
  for (const version of candidates) {
    const next = result.replace(
      versionOccurrencePattern(version),
      VERSION_TOKEN,
    );
    if (next !== result) return next;
  }
  const found = result.match(dottedVersionInText()) || [];
  const unique = [...new Set(found)];
  if (unique.length === 1) {
    return result.replace(versionOccurrencePattern(unique[0]), VERSION_TOKEN);
  }
  return result;
};

export const resolveMessageTemplate = (template, version) => {
  if (template == null) return '';
  const text = String(template);
  if (!text) return '';
  if (version == null || version === '') return text;
  return text.replace(tokenPattern(), String(version));
};
