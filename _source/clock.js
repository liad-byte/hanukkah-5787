/* GUX Hanukkah 5787: deterministic display clock, with no storage or DOM access.
 * Tel Aviv schedule checked against Hebcal on 2026-12-03.
 * https://www.hebcal.com/hebcal?c=on&geo=geoname&geonameid=293397&year=2026&yt=G
 * These are moments in a digital greeting, not a ritual-lighting guide.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HanukkahClock = api;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  var TIME_ZONE = 'Asia/Jerusalem';
  var WINDOW_MS = 60 * 60 * 1000;
  // A candle melts like a real one: down to a stub in an hour, then it keeps
  // burning low until the next lighting (Liad, 2026-12-03).
  var MELT_MS = 60 * 60 * 1000;
  // In the last hour before the next lighting the stubs burn down and go out (Liad, 2026-12-04).
  var BURN_MS = 60 * 60 * 1000;
  var ARCHIVE_AT = Date.parse('2026-12-12T17:17:00+02:00');
  var SCHEDULE = Object.freeze([
    ['2026-12-04', '16:15', 'before-shabbat'],
    ['2026-12-05', '17:16', 'after-shabbat'],
    ['2026-12-06', '16:55', 'weekday'],
    ['2026-12-07', '16:55', 'weekday'],
    ['2026-12-08', '16:55', 'weekday'],
    ['2026-12-09', '16:55', 'weekday'],
    ['2026-12-10', '16:56', 'weekday'],
    ['2026-12-11', '16:16', 'before-shabbat']
  ].map(function (row, i) {
    var iso = row[0] + 'T' + row[1] + ':00+02:00';
    return Object.freeze({
      night: i + 1,
      localDate: row[0],
      localTime: row[1],
      rule: row[2],
      iso: iso,
      timestamp: Date.parse(iso)
    });
  }));

  function validNight(value) {
    return (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 8) ||
      (typeof value === 'string' && /^[0-8]$/.test(value));
  }

  function validPhase(value) {
    return value === 'window' || value === 'lit' || value === 'low';
  }

  // Call explicitly with location.search; this module never reads browser state.
  // Invalid/ambiguous nights disable the entire override. A valid night defaults to lit.
  function parseQuery(search) {
    var params = new URLSearchParams(typeof search === 'string' ? search : '');
    var nights = params.getAll('night');
    var phases = params.getAll('phase');
    if (nights.length !== 1 || !validNight(nights[0]) || phases.length > 1) return {};
    return {
      night: Number(nights[0]),
      phase: validPhase(phases[0]) ? phases[0] : 'lit'
    };
  }

  function timestamp(value) {
    if (value === undefined) return Date.now();
    if (value instanceof Date) value = value.getTime();
    if (typeof value === 'string') {
      // Requiring an offset prevents the viewer's local time zone changing the scene.
      if (!/(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) {
        throw new TypeError('now must include a UTC offset or be an epoch timestamp');
      }
      value = Date.parse(value);
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new TypeError('now must be a valid Date, ISO timestamp, or epoch milliseconds');
    }
    return value;
  }

  function hasLitNight(collection, night) {
    if (collection instanceof Set) return collection.has(night) || collection.has(String(night));
    if (Array.isArray(collection)) return collection.indexOf(night) !== -1 || collection.indexOf(String(night)) !== -1;
    return !!(collection && typeof collection === 'object' && collection[night] === true);
  }

  /**
   * getState({ now, night, phase, litNights })
   * now: Date, absolute ISO string, or epoch milliseconds (defaults to Date.now()).
   * night/phase: optional visual-review override, usually from parseQuery().
   * litNights: caller-owned Array, Set, or { [night]: true }; no writes occur here.
   * litAt: optional { [night]: epoch ms } of when this visitor lit that night's candle.
   *   Melting then starts from their own lighting moment, so nothing jumps.
   * Candle indices are left-to-right, 0..7. The shamash is always separate.
   */
  function getState(options) {
    options = options || {};
    var realNow = timestamp(options.now);
    var debug = validNight(options.night);
    var night = debug ? Number(options.night) : 0;
    if (!debug) {
      for (var i = 0; i < SCHEDULE.length; i++) {
        if (realNow >= SCHEDULE[i].timestamp) night = i + 1;
      }
    }
    var archive = !debug && realNow >= ARCHIVE_AT;
    var start = night ? SCHEDULE[night - 1].timestamp : null;
    var end = night === 8 ? ARCHIVE_AT : SCHEDULE[night].timestamp;
    var effectiveNow = realNow;
    var requestedPhase = validPhase(options.phase) ? options.phase : 'lit';
    if (debug) {
      effectiveNow = night === 0 ? SCHEDULE[0].timestamp - 1 :
        start + (end - start) * (requestedPhase === 'window' ? 0 : requestedPhase === 'low' ? 0.96 : 0.08);
    }

    var progress = night && !archive ? Math.max(0, Math.min(1, (effectiveNow - start) / (end - start))) : 0;
    var windowOpen = !!night && !archive && effectiveNow >= start && effectiveNow < start + WINDOW_MS;
    var wasLit = hasLitNight(options.litNights, night);
    var needsLighting = windowOpen && !wasLit;
    var melt = 0;
    if (night && !archive) {
      if (debug) {
        melt = requestedPhase === 'window' ? 0 : requestedPhase === 'low' ? 1 : 0.08;
      } else if (!needsLighting) {
        var meltStart = start;
        var at = options.litAt && typeof options.litAt === 'object' ? Number(options.litAt[night]) : NaN;
        if (wasLit && Number.isFinite(at) && at >= start && at < start + WINDOW_MS) meltStart = at;
        melt = Math.max(0, Math.min(1, (effectiveNow - meltStart) / MELT_MS));
      }
    }
    var burnout = night && !archive && !needsLighting ? Math.max(0, Math.min(1, (effectiveNow - (end - BURN_MS)) / BURN_MS)) : 0;
    var statePhase = !night ? 'before' : archive ? 'archive' : needsLighting ? 'window' : burnout >= 1 ? 'out' : melt >= 1 ? 'low' : 'lit';
    var newestIndex = night ? 8 - night : null;
    var targetIndex = needsLighting ? newestIndex : null;
    var heightRatio = 1 - 0.78 * melt;
    var placedIndices = [];
    var litIndices = [];
    var candles = Array.from({ length: 8 }, function (_, index) {
      var placed = night > 0 && index >= newestIndex;
      var lit = placed && index !== targetIndex;
      if (placed) placedIndices.push(index);
      if (lit) litIndices.push(index);
      return {
        index: index,
        placed: placed,
        lit: lit,
        target: index === targetIndex,
        heightRatio: lit ? heightRatio : 1
      };
    });
    var nextTimestamp = archive ? null : end;
    return {
      timeZone: TIME_ZONE,
      nowTimestamp: realNow,
      effectiveTimestamp: effectiveNow,
      debug: debug,
      night: night,
      activeNight: night,
      phase: statePhase,
      candleCount: night,
      litCount: litIndices.length,
      shamashLit: night > 0,
      progress: progress,
      melt: melt,
      burnout: burnout,
      heightRatio: heightRatio,
      newestIndex: newestIndex,
      targetIndex: targetIndex,
      placedIndices: placedIndices,
      litIndices: litIndices,
      candles: candles,
      canLight: needsLighting,
      isArchive: archive,
      event: night ? SCHEDULE[night - 1] : null,
      startTimestamp: start,
      nextTimestamp: nextTimestamp,
      nextNight: archive || night === 8 ? null : night + 1,
      nextEvent: archive ? null : night === 8 ? 'archive' : 'lighting',
      remainingMs: nextTimestamp === null ? 0 : Math.max(0, nextTimestamp - effectiveNow),
      lightingWindow: {
        startTimestamp: start,
        endTimestamp: start === null ? null : start + WINDOW_MS,
        isOpen: windowOpen,
        remainingMs: windowOpen ? Math.max(0, start + WINDOW_MS - effectiveNow) : 0
      }
    };
  }

  return Object.freeze({
    TIME_ZONE: TIME_ZONE,
    WINDOW_MS: WINDOW_MS,
    ARCHIVE_AT: ARCHIVE_AT,
    SCHEDULE: SCHEDULE,
    parseQuery: parseQuery,
    getState: getState
  });
});
