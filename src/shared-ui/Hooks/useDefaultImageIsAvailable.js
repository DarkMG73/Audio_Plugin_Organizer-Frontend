function functionsForDefaultImage(functionsArray) {
  if (Array.isArray(functionsArray)) return functionsArray;
  if (typeof functionsArray === 'string' && functionsArray.trim()) {
    return [functionsArray];
  }
  return [];
}

const useDefaultImageIsAvailable = () => {
  const defaultImageIsAvailable = (functionsArray, defaultImgObj) => {
    const cleanFunctionsArray = functionsForDefaultImage(functionsArray).filter(
      (item) => {
        if (item == null) return false;
        const eligibleTypes = ['String', 'Array'];
        if (
          item.constructor &&
          eligibleTypes.includes(item.constructor.name)
        ) {
          return item.length > 0;
        }
        return false;
      },
    );

    const groomName = (name) =>
      name && typeof name === 'string'
        ? name.replace(/ /g, '-').toLowerCase()
        : '';

    const imageGetter = (indexOfcleanFuncArr) => {
      return defaultImgObj[
        groomName(cleanFunctionsArray[indexOfcleanFuncArr], cleanFunctionsArray)
      ][0].src;
    };

    // See if image exists: "audio effects" is skipped to use the actual effect image.
    if (cleanFunctionsArray.length > 0) {
      if (
        cleanFunctionsArray.length === 1 ||
        groomName(cleanFunctionsArray[0]) !== 'audio-effects'
      ) {
        try {
          return imageGetter(0);
        } catch {
          return false;
        }
      } else {
        try {
          return imageGetter(1);
        } catch {
          return false;
        }
      }
    }

    return false;
  };

  return defaultImageIsAvailable;
};

export default useDefaultImageIsAvailable;
