// local storage helpers - source: http://stackoverflow.com/questions/2010892/storing-objects-in-html5-localstorage/3146971#3146971
Storage.prototype.setObject = function (key, value) {
  this.setItem(key, JSON.stringify(value));
};

Storage.prototype.getObject = function (key) {
  var value = this.getItem(key);
  return value && JSON.parse(value);
};

Storage.prototype.removeObject = function (key) {
  this.removeItem(key);
};

var RADIUS_STORAGE_KEY = "pjgs.pj-galaxy-attack.v1";

$.setupStorage = function () {
  try {
    if (
      !localStorage.getItem(RADIUS_STORAGE_KEY) &&
      localStorage.getItem("radiusraid")
    ) {
      localStorage.setItem(
        RADIUS_STORAGE_KEY,
        localStorage.getItem("radiusraid"),
      );
    }
  } catch (_e) {}

  $.storage = (function () {
    try {
      return localStorage.getObject(RADIUS_STORAGE_KEY);
    } catch (_e) {
      return null;
    }
  })() || {
    mute: 0,
    autofire: 0,
    score: 0,
    level: 0,
    rounds: 0,
    kills: 0,
    bullets: 0,
    powerups: 0,
    time: 0,
  };
};

$.updateStorage = function () {
  try {
    localStorage.setObject(RADIUS_STORAGE_KEY, $.storage);
  } catch (_e) {}
};

$.clearStorage = function () {
  try {
    localStorage.removeObject(RADIUS_STORAGE_KEY);
  } catch (_e) {}
  $.setupStorage();
};
