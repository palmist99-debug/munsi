      /* ── ES5 유틸리티 ── */
      function extend(target) {
        var out = target || {};
        for (var i = 1; i < arguments.length; i++) {
          var src = arguments[i];
          if (!src) continue;
          for (var k in src) {
            if (Object.prototype.hasOwnProperty.call(src, k)) out[k] = src[k];
          }
        }
        return out;
      }
      function pad2(n) {
        var num = Number(n) || 0;
        return (num < 10 && num >= 0 ? "0" : "") + String(num);
      }
      function clampInt(v, min, max, fallback) {
        var n = typeof v === "number" ? v : Number(v);
        if (!isFinite(n)) return fallback;
        n = Math.round(n);
        if (n < min) return min;
        if (n > max) return max;
        return n;
      }
      function clampFloat(v, min, max, fallback) {
        var n = typeof v === "number" ? v : Number(v);
        if (!isFinite(n)) return fallback;
        if (n < min) return min;
        if (n > max) return max;
        return n;
      }
      function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
      }
      function closestAttr(el, attr) {
        while (el && el.nodeType === 1) {
          if (el.hasAttribute(attr)) return el;
          el = el.parentNode;
        }
        return null;
      }

      /* ── 내장 문장 메타데이터 동적 파생 ── */
      var BUILTIN_LIST = [];
      var BUILTIN_MAP = {};
      var LEGACY_ID_MAP = {};
      var ALL_AUTHORS = [];
      var ALL_CATEGORIES = [];
      (function initSeedMetadata() {
        var authorSeen = {};
        var catSeen = {};
        for (var i = 0; i < SEED.length; i++) {
          var raw = SEED[i];
          var id = String(raw.id);
          var author = raw.author ? String(raw.author) : "";
          var category = raw.category ? String(raw.category) : "스토아 철학";
          var item = {
            id: id,
            legacyIndex: typeof raw.legacyIndex === "number" ? raw.legacyIndex : null,
            content: String(raw.content || ""),
            author: author,
            source: raw.source ? String(raw.source) : "",
            originalText: raw.originalText ? String(raw.originalText) : "",
            category: category,
            timeOfDay: Array.isArray(raw.timeOfDay) ? raw.timeOfDay.slice() : [],
            seasons: Array.isArray(raw.seasons) ? raw.seasons.slice() : []
          };
          BUILTIN_LIST.push(item);
          BUILTIN_MAP[id] = item;
          if (item.legacyIndex !== null) {
            LEGACY_ID_MAP[String(item.legacyIndex)] = id;
            LEGACY_ID_MAP["b:" + item.legacyIndex] = id;
          }
          if (author && !authorSeen[author]) {
            authorSeen[author] = true;
            ALL_AUTHORS.push(author);
          }
          if (category && !catSeen[category]) {
            catSeen[category] = true;
            ALL_CATEGORIES.push(category);
          }
        }
      })();

      function migrateSentenceId(id) {
        if (id == null) return null;
        var s = String(id);
        return LEGACY_ID_MAP[s] || s;
      }

      /* ── 상수 ── */
      var WEATHERS = ["맑음", "흐림", "눈", "비", "바람"];
      var STORE_KEY = "munsi.store.v1";
      var STORE_VERSION = 2;
      var WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
      var AUTO_OPTIONS = [0, 1, 5, 10];
      var DISPLAY_MODES = ["ORIGINAL", "MUNSI", "BOTH"];
      var TOP_LINE_MODES = ["날씨+시계", "시계", "날씨", "끄기"];
      var MAX_DAILY_ENTRIES = 14;
      var HINT_AUTO_LIMIT = 3;

      var WEATHER_LOCATIONS = [
        { key: "bangbae", name: "방배동 (서울)", lat: 37.4816, lon: 126.9976, wttr: "Seoul" },
        { key: "seoul", name: "서울", lat: 37.5665, lon: 126.9780, wttr: "Seoul" },
        { key: "incheon", name: "인천", lat: 37.4563, lon: 126.7052, wttr: "Incheon" },
        { key: "suwon", name: "수원", lat: 37.2636, lon: 127.0286, wttr: "Suwon" },
        { key: "daejeon", name: "대전", lat: 36.3504, lon: 127.3845, wttr: "Daejeon" },
        { key: "daegu", name: "대구", lat: 35.8714, lon: 128.6014, wttr: "Daegu" },
        { key: "gwangju", name: "광주", lat: 35.1595, lon: 126.8526, wttr: "Gwangju" },
        { key: "busan", name: "부산", lat: 35.1796, lon: 129.0756, wttr: "Busan" },
        { key: "jeju", name: "제주", lat: 33.4996, lon: 126.5312, wttr: "Jeju" }
      ];

      function findWeatherPreset(key) {
        for (var i = 0; i < WEATHER_LOCATIONS.length; i++) {
          if (WEATHER_LOCATIONS[i].key === key) return WEATHER_LOCATIONS[i];
        }
        return null;
      }

      function normalizeWeatherLocation(raw) {
        var def = WEATHER_LOCATIONS[0];
        if (!raw || typeof raw !== "object") return extend({}, def);
        if (raw.key && raw.key !== "custom") {
          var preset = findWeatherPreset(raw.key);
          if (preset) return extend({}, preset);
        }
        if (raw.key === "custom") {
          var lat = clampFloat(raw.lat, -90, 90, def.lat);
          var lon = clampFloat(raw.lon, -180, 180, def.lon);
          var name = typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 30) : "직접 설정";
          var wttr = typeof raw.wttr === "string" && raw.wttr.trim() ? raw.wttr.trim().slice(0, 40) : (lat.toFixed(4) + "," + lon.toFixed(4));
          return { key: "custom", name: name, lat: lat, lon: lon, wttr: wttr };
        }
        return extend({}, def);
      }

      var DEFAULT_SETTINGS = {
        fontSize: 30,
        yPosition: 46,
        showAuthor: true,
        showSource: false,
        showHint: false,
        autoMinutes: 5,
        seenOpening: false,
        displayMode: "MUNSI",
        selectedAuthors: ALL_AUTHORS.slice(),
        selectedCategories: ALL_CATEGORIES.slice(),
        topLineMode: "시계",
        weatherLocation: extend({}, WEATHER_LOCATIONS[0])
      };

      /* ── 통합 UI 임시 상태 ── */
      var ui = {
        view: "frame", // frame | panel | logWrite | logs | sentences | sentenceForm
        currentId: null,
        recent: [],
        historyStack: [],
        editingSentence: null,
        formReturnView: "sentences",
        logDraftWeather: null,
        editingLogId: null,
        editingLogSection: null,
        editVibe: null,
        confirmLogId: null,
        confirmLogSection: null,
        listFilter: "all",
        confirmSentenceId: null,
        importPreview: null,
        importError: "",
        backupNotice: "",
        exportFallbackJson: "",
        storageError: "",
        renderedDate: "",
        autoTimer: null,
        clockTimer: null,
        singleTimer: null,
        longTimer: null,
        lastTap: 0
      };

      /* ── 날짜 / 시간대 / 계절 헬퍼 ── */
      function localToday(d) {
        var now = d || new Date();
        return now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
      }
      function formatDate(dateStr) {
        var p = String(dateStr || "").split("-");
        if (p.length !== 3) return String(dateStr || "");
        return p[0] + "년 " + Number(p[1]) + "월 " + Number(p[2]) + "일";
      }
      function formatClock(d) {
        var h = d.getHours(), h12 = h % 12 === 0 ? 12 : h % 12;
        return (h < 12 ? "오전" : "오후") + " " + h12 + ":" + pad2(d.getMinutes());
      }
      function formatDateLine(d) {
        return (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + WEEKDAYS[d.getDay()] + "요일";
      }
      function fmtTemp(n) { return String(Math.round(n)).replace("-", "−") + "°"; }
      function formatFetchedAt(ts) {
        var d = new Date(ts);
        return (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + formatClock(d);
      }
      function currentTimeOfDay(d) {
        var h = (d || new Date()).getHours();
        if (h >= 4 && h <= 6) return "dawn";
        if (h >= 7 && h <= 11) return "morning";
        if (h >= 12 && h <= 17) return "afternoon";
        if (h >= 18 && h <= 21) return "evening";
        return "night";
      }
      function currentSeason(d) {
        var m = (d || new Date()).getMonth() + 1;
        if (m >= 3 && m <= 5) return "spring";
        if (m >= 6 && m <= 8) return "summer";
        if (m >= 9 && m <= 11) return "autumn";
        return "winter";
      }
      function matchesMoment(s, now) {
        if (s.timeOfDay && s.timeOfDay.length && s.timeOfDay.indexOf(currentTimeOfDay(now)) === -1) return false;
        if (s.seasons && s.seasons.length && s.seasons.indexOf(currentSeason(now)) === -1) return false;
        return true;
      }

      /* ── 저장소 정규화 & v1→v2 마이그레이션 ── */
      function defaultStore() {
        return {
          version: STORE_VERSION,
          settings: normalizeSettings(null),
          builtinFlags: {},
          userSentences: [],
          logs: [],
          daily: {},
          weatherCache: null,
          hintCount: 0,
          seq: 0
        };
      }
      function filterUniqueFromList(arr, allowed) {
        if (!Array.isArray(arr)) return allowed.slice();
        var out = [];
        var seen = {};
        for (var i = 0; i < arr.length; i++) {
          var v = String(arr[i]);
          if (allowed.indexOf(v) !== -1 && !seen[v]) {
            seen[v] = true;
            out.push(v);
          }
        }
        return out.length ? out : allowed.slice();
      }
      function normalizeSettings(raw) {
        var src = raw && typeof raw === "object" ? raw : {};
        var dm = src.displayMode === "TRANSLATION" ? "MUNSI" : src.displayMode;
        if (DISPLAY_MODES.indexOf(dm) === -1) dm = DEFAULT_SETTINGS.displayMode;
        var autoMin = Number(src.autoMinutes);
        if (AUTO_OPTIONS.indexOf(autoMin) === -1) autoMin = DEFAULT_SETTINGS.autoMinutes;
        var topMode = TOP_LINE_MODES.indexOf(src.topLineMode) !== -1 ? src.topLineMode : DEFAULT_SETTINGS.topLineMode;
        return {
          fontSize: clampInt(src.fontSize, 18, 52, DEFAULT_SETTINGS.fontSize),
          yPosition: clampInt(src.yPosition, 10, 85, DEFAULT_SETTINGS.yPosition),
          showAuthor: typeof src.showAuthor === "boolean" ? src.showAuthor : DEFAULT_SETTINGS.showAuthor,
          showSource: typeof src.showSource === "boolean" ? src.showSource : DEFAULT_SETTINGS.showSource,
          showHint: typeof src.showHint === "boolean" ? src.showHint : DEFAULT_SETTINGS.showHint,
          autoMinutes: autoMin,
          seenOpening: typeof src.seenOpening === "boolean" ? src.seenOpening : DEFAULT_SETTINGS.seenOpening,
          displayMode: dm,
          selectedAuthors: filterUniqueFromList(src.selectedAuthors, ALL_AUTHORS),
          selectedCategories: filterUniqueFromList(src.selectedCategories, ALL_CATEGORIES),
          topLineMode: topMode,
          weatherLocation: normalizeWeatherLocation(src.weatherLocation)
        };
      }
      function pruneDaily(daily) {
        if (!daily || typeof daily !== "object") return {};
        var keys = [];
        for (var k in daily) {
          if (Object.prototype.hasOwnProperty.call(daily, k) && /^\d{4}-\d{2}-\d{2}$/.test(k) && daily[k]) {
            keys.push(k);
          }
        }
        keys.sort();
        if (keys.length > MAX_DAILY_ENTRIES) {
          keys = keys.slice(keys.length - MAX_DAILY_ENTRIES);
        }
        var out = {};
        for (var i = 0; i < keys.length; i++) {
          out[keys[i]] = migrateSentenceId(daily[keys[i]]);
        }
        return out;
      }
      function extractSeqFromId(id) {
        var m = /^[ul]:(\d+)$/.exec(String(id || ""));
        return m ? Number(m[1]) : 0;
      }
      function normalizeWeatherCache(raw) {
        if (!raw || typeof raw !== "object" || !raw.payload || typeof raw.payload !== "object") return null;
        var ts = Number(raw.fetchedAt);
        if (!isFinite(ts) || ts <= 0) return null;
        var p = raw.payload;
        var temp = p.temperature != null ? Number(p.temperature) : null;
        var high = p.high != null ? Number(p.high) : null;
        var low = p.low != null ? Number(p.low) : null;
        return {
          fetchedAt: ts,
          locationKey: typeof raw.locationKey === "string" ? raw.locationKey : "",
          payload: {
            description: typeof p.description === "string" ? p.description.slice(0, 30) : "",
            temperature: temp != null && isFinite(temp) ? temp : null,
            high: high != null && isFinite(high) ? high : null,
            low: low != null && isFinite(low) ? low : null
          }
        };
      }
      function migrateStore(raw) {
        if (!raw || typeof raw !== "object") return defaultStore();
        var normSettings = normalizeSettings(raw.settings);
        var flags = {};
        if (raw.builtinFlags && typeof raw.builtinFlags === "object") {
          for (var fk in raw.builtinFlags) {
            if (!Object.prototype.hasOwnProperty.call(raw.builtinFlags, fk)) continue;
            var entry = raw.builtinFlags[fk];
            if (!entry || typeof entry !== "object") continue;
            var mappedKey = migrateSentenceId(fk);
            if (!mappedKey) continue;
            var fav = !!entry.fav;
            var hidden = !!entry.hidden;
            if (fav || hidden) {
              var prev = flags[mappedKey] || { fav: false, hidden: false };
              flags[mappedKey] = { fav: prev.fav || fav, hidden: prev.hidden || hidden };
            }
          }
        }
        var maxSeq = clampInt(raw.seq, 0, 1000000000, 0);
        var userSentences = [];
        var seenUser = {};
        if (Array.isArray(raw.userSentences)) {
          for (var i = 0; i < raw.userSentences.length; i++) {
            var u = raw.userSentences[i];
            if (!u || typeof u !== "object") continue;
            var content = typeof u.content === "string" ? u.content.trim().slice(0, 500) : "";
            if (!content) continue;
            var uid = typeof u.id === "string" && u.id.trim() ? u.id.trim() : ("u:" + (++maxSeq));
            if (seenUser[uid]) continue;
            seenUser[uid] = true;
            maxSeq = Math.max(maxSeq, extractSeqFromId(uid));
            userSentences.push({
              id: uid,
              content: content,
              author: typeof u.author === "string" ? u.author.trim().slice(0, 60) : "",
              source: typeof u.source === "string" ? u.source.trim().slice(0, 80) : "",
              isHidden: !!u.isHidden,
              isFavorite: !!u.isFavorite
            });
          }
        }
        var logs = [];
        var seenLog = {};
        if (Array.isArray(raw.logs)) {
          for (var j = 0; j < raw.logs.length; j++) {
            var l = raw.logs[j];
            if (!l || typeof l !== "object") continue;
            var dateStr = typeof l.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(l.date) ? l.date : localToday();
            var lid = typeof l.id === "string" && l.id.trim() ? l.id.trim() : ("l:" + (++maxSeq));
            if (seenLog[lid]) continue;
            seenLog[lid] = true;
            maxSeq = Math.max(maxSeq, extractSeqFromId(lid));
            var vibe = WEATHERS.indexOf(l.weatherVibe) !== -1 ? l.weatherVibe : null;
            var note = typeof l.userNote === "string" ? l.userNote.slice(0, 2000) : "";
            logs.push({
              id: lid,
              date: dateStr,
              sentenceId: l.sentenceId ? migrateSentenceId(l.sentenceId) : null,
              sentenceSnapshot: typeof l.sentenceSnapshot === "string" ? l.sentenceSnapshot.slice(0, 500) : "",
              authorSnapshot: typeof l.authorSnapshot === "string" ? l.authorSnapshot.slice(0, 60) : "",
              weatherVibe: vibe,
              userNote: note,
              createdAt: typeof l.createdAt === "string" ? l.createdAt : new Date().toISOString()
            });
          }
        }
        var defaultHintCount = normSettings.seenOpening ? HINT_AUTO_LIMIT : 0;
        var hintCount = raw.hintCount != null ? clampInt(raw.hintCount, 0, 99, defaultHintCount) : defaultHintCount;
        return {
          version: STORE_VERSION,
          settings: normSettings,
          builtinFlags: flags,
          userSentences: userSentences,
          logs: logs,
          daily: pruneDaily(raw.daily),
          weatherCache: normalizeWeatherCache(raw.weatherCache),
          hintCount: hintCount,
          seq: maxSeq
        };
      }
      function loadStore() {
        try {
          var raw = localStorage.getItem(STORE_KEY);
          if (!raw) return defaultStore();
          var parsed = JSON.parse(raw);
          var migrated = migrateStore(parsed);
          if (!parsed || parsed.version !== STORE_VERSION) {
            try { localStorage.setItem(STORE_KEY, JSON.stringify(migrated)); } catch (e2) {}
          }
          return migrated;
        } catch (e) {
          return defaultStore();
        }
      }
      function saveStore() {
        try {
          localStorage.setItem(STORE_KEY, JSON.stringify(store));
          ui.storageError = "";
          return true;
        } catch (e) {
          ui.storageError = "기기에 저장하지 못했어요. 저장 공간이나 브라우저 설정을 확인해 주세요.";
          return false;
        }
      }

      var store = loadStore();
      var settings = store.settings;

      /* ── 문장 캐시 & 필터 ── */
      var sentencesCache = null;
      function invalidateSentencesCache() {
        sentencesCache = null;
      }
      function sentences() {
        if (sentencesCache) return sentencesCache;
        var out = [];
        for (var i = 0; i < BUILTIN_LIST.length; i++) {
          var s = BUILTIN_LIST[i];
          var f = store.builtinFlags[s.id] || {};
          out.push({
            id: s.id,
            content: s.content,
            author: s.author,
            source: s.source,
            originalText: s.originalText,
            category: s.category,
            timeOfDay: s.timeOfDay,
            seasons: s.seasons,
            sourceType: "BUILTIN",
            isHidden: !!f.hidden,
            isFavorite: !!f.fav
          });
        }
        for (var j = 0; j < store.userSentences.length; j++) {
          var u = store.userSentences[j];
          out.push({
            id: u.id,
            content: u.content,
            author: u.author,
            source: u.source,
            originalText: "",
            category: "",
            timeOfDay: [],
            seasons: [],
            sourceType: "USER_ADDED",
            isHidden: !!u.isHidden,
            isFavorite: !!u.isFavorite
          });
        }
        sentencesCache = out;
        return out;
      }
      function isSentenceFilterEnabled(s) {
        if (s.sourceType !== "BUILTIN") return true;
        if (s.author && settings.selectedAuthors.indexOf(s.author) === -1) return false;
        if (ALL_CATEGORIES.length > 1 && s.category && settings.selectedCategories.indexOf(s.category) === -1) return false;
        return true;
      }
      function isVisibleSentence(s) {
        return !!s && !s.isHidden && isSentenceFilterEnabled(s);
      }
      function visibleSentences(list) {
        return list.filter(isVisibleSentence);
      }
      function findSentenceById(id) {
        if (!id) return null;
        var list = sentences();
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === id) return list[i];
        }
        return null;
      }
      function currentSentence() {
        return findSentenceById(ui.currentId);
      }
      function frameLines(sentence) {
        var original = (sentence.originalText || "").trim();
        if (settings.displayMode === "ORIGINAL") return { primary: original || sentence.content, secondary: null };
        if (settings.displayMode === "BOTH" && original) return { primary: original, secondary: sentence.content };
        return { primary: sentence.content, secondary: null };
      }

      /* ── 날씨: 선택 기능, 오프라인/로딩 시 액자에는 에러를 띄우지 않음 ── */
      var WCODE = {
        0: "맑음", 1: "대체로 맑음", 2: "구름 조금", 3: "흐림", 45: "안개", 48: "안개",
        51: "이슬비", 53: "이슬비", 55: "이슬비", 56: "비", 57: "비", 61: "비", 63: "비", 65: "비",
        66: "비", 67: "비", 71: "눈", 73: "눈", 75: "눈", 77: "눈", 80: "소나기", 81: "소나기", 82: "소나기",
        85: "눈", 86: "눈", 95: "천둥번개", 96: "천둥번개", 99: "천둥번개"
      };
      var WWO = {
        113: "맑음", 116: "구름 조금", 119: "흐림", 122: "흐림", 143: "안개", 248: "안개", 260: "안개",
        176: "소나기", 263: "이슬비", 266: "이슬비", 182: "비", 185: "비", 281: "비", 284: "비", 293: "비",
        296: "비", 299: "비", 302: "비", 305: "비", 308: "비", 311: "비", 314: "비", 317: "비", 350: "비",
        353: "소나기", 356: "소나기", 359: "소나기",
        179: "눈", 227: "눈", 230: "눈", 320: "눈", 323: "눈", 326: "눈", 329: "눈", 332: "눈", 335: "눈",
        338: "눈", 368: "눈", 371: "눈", 395: "눈", 362: "눈·비", 365: "눈·비", 374: "비", 377: "비",
        200: "천둥번개", 386: "천둥번개", 389: "천둥번개", 392: "천둥번개"
      };
      var weatherState = "idle"; /* idle | loading | ok | fail */
      var weatherFails = 0;
      var weatherRetryTimer = null;
      var weatherReqId = 0;
      var activeWeatherAbort = null;
      var activeWeatherXhr = null;

      function isWeatherModeOn() {
        return settings.topLineMode === "날씨+시계" || settings.topLineMode === "날씨";
      }
      function weatherPayload() {
        var c = store.weatherCache;
        return c && c.payload ? c.payload : null;
      }
      function formatWeatherSummary(w) {
        if (!w) return null;
        var head = [w.description, w.temperature != null ? fmtTemp(w.temperature) : null].filter(Boolean).join(" ");
        var range = (w.high != null && w.low != null) ? "최고 " + fmtTemp(w.high) + " · 최저 " + fmtTemp(w.low) : null;
        return [head, range].filter(Boolean).join(" · ") || null;
      }
      /* 액자 상단용: 캐시된 날씨가 없으면 아무 문구도 표시하지 않음 */
      function weatherFrameText() {
        return formatWeatherSummary(weatherPayload());
      }
      /* 설정 화면용: 로딩/실패 상태를 안내 */
      function weatherPanelStatus() {
        var summary = formatWeatherSummary(weatherPayload());
        if (summary) return "지금 — " + summary;
        if (weatherState === "loading") return "날씨를 불러오고 있어요.";
        if (weatherState === "fail") return "날씨를 받아오지 못했어요. 와이파이를 확인해 주세요.";
        return "아직 받아 온 날씨가 없어요.";
      }
      function abortActiveWeather() {
        if (activeWeatherAbort) {
          try { activeWeatherAbort.abort(); } catch (e) {}
          activeWeatherAbort = null;
        }
        if (activeWeatherXhr) {
          try { activeWeatherXhr.abort(); } catch (e2) {}
          activeWeatherXhr = null;
        }
      }
      function xhrGetJSON(url, reqId, done) {
        try {
          var x = new XMLHttpRequest();
          activeWeatherXhr = x;
          x.open("GET", url, true);
          x.timeout = 15000;
          x.onreadystatechange = function () {
            if (x.readyState !== 4) return;
            if (activeWeatherXhr === x) activeWeatherXhr = null;
            if (reqId !== weatherReqId) return;
            if (x.status >= 200 && x.status < 300) {
              try { done(JSON.parse(x.responseText)); } catch (e) { done(null); }
            } else {
              done(null);
            }
          };
          x.ontimeout = function () {
            if (activeWeatherXhr === x) activeWeatherXhr = null;
            if (reqId === weatherReqId) done(null);
          };
          x.onerror = function () {
            if (activeWeatherXhr === x) activeWeatherXhr = null;
            if (reqId === weatherReqId) done(null);
          };
          x.send();
        } catch (e) {
          if (reqId === weatherReqId) done(null);
        }
      }
      function getJSON(url, reqId, done) {
        var finished = false;
        function once(j) {
          if (!finished && reqId === weatherReqId) {
            finished = true;
            done(j);
          }
        }
        if (window.fetch) {
          try {
            var opts = {};
            if (typeof AbortController === "function") {
              var ctrl = new AbortController();
              activeWeatherAbort = ctrl;
              opts.signal = ctrl.signal;
            }
            fetch(url, opts).then(function (r) {
              if (!r.ok) throw new Error("http " + r.status);
              return r.json();
            }).then(function (j) {
              activeWeatherAbort = null;
              once(j);
            }).catch(function () {
              activeWeatherAbort = null;
              if (reqId !== weatherReqId) return;
              xhrGetJSON(url, reqId, once);
            });
            return;
          } catch (e) { /* XHR 폴백으로 이어진다 */ }
        }
        xhrGetJSON(url, reqId, once);
      }
      function saveWeather(payload, reqId) {
        if (reqId !== weatherReqId) return;
        weatherFails = 0;
        weatherState = "ok";
        if (weatherRetryTimer) { clearTimeout(weatherRetryTimer); weatherRetryTimer = null; }
        store.weatherCache = {
          fetchedAt: Date.now(),
          locationKey: settings.weatherLocation.key + ":" + settings.weatherLocation.lat + "," + settings.weatherLocation.lon,
          payload: payload
        };
        saveStore();
        updateTopLine();
        if (ui.view === "panel") render();
      }
      function weatherFailed(reqId) {
        if (reqId !== weatherReqId) return;
        weatherState = "fail";
        weatherFails += 1;
        updateTopLine();
        if (ui.view === "panel") render();
        if (weatherRetryTimer) clearTimeout(weatherRetryTimer);
        var delay = weatherFails <= 1 ? 30 * 1000 : weatherFails === 2 ? 2 * 60 * 1000 : 5 * 60 * 1000;
        weatherRetryTimer = setTimeout(function () { fetchWeather(true); }, delay);
      }
      function fetchWeather(force) {
        var isForced = force === true;
        if (!isWeatherModeOn()) {
          if (weatherRetryTimer) { clearTimeout(weatherRetryTimer); weatherRetryTimer = null; }
          abortActiveWeather();
          weatherReqId += 1;
          weatherState = "idle";
          return;
        }
        var loc = settings.weatherLocation;
        var locKey = loc.key + ":" + loc.lat + "," + loc.lon;
        var c = store.weatherCache;
        if (!isForced && c && c.locationKey === locKey && Date.now() - c.fetchedAt < 30 * 60 * 1000) {
          weatherState = "ok";
          return;
        }
        if (!isForced && weatherState === "loading") return;
        if (isForced) {
          if (weatherRetryTimer) { clearTimeout(weatherRetryTimer); weatherRetryTimer = null; }
          abortActiveWeather();
        }
        weatherReqId += 1;
        var reqId = weatherReqId;
        weatherState = "loading";
        var url = "https://api.open-meteo.com/v1/forecast?latitude=" + encodeURIComponent(String(loc.lat))
          + "&longitude=" + encodeURIComponent(String(loc.lon))
          + "&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min"
          + "&timezone=Asia%2FSeoul&forecast_days=1";
        getJSON(url, reqId, function (j) {
          if (reqId !== weatherReqId) return;
          if (j && j.current && j.current.temperature_2m != null) {
            saveWeather({
              description: WCODE[j.current.weather_code] || "",
              temperature: Number(j.current.temperature_2m),
              high: j.daily && j.daily.temperature_2m_max ? Number(j.daily.temperature_2m_max[0]) : null,
              low: j.daily && j.daily.temperature_2m_min ? Number(j.daily.temperature_2m_min[0]) : null
            }, reqId);
          } else {
            var wttrQuery = encodeURIComponent(loc.wttr || (loc.lat + "," + loc.lon));
            getJSON("https://wttr.in/" + wttrQuery + "?format=j1", reqId, function (j2) {
              if (reqId !== weatherReqId) return;
              var cur = j2 && j2.current_condition && j2.current_condition[0];
              var day = j2 && j2.weather && j2.weather[0];
              if (cur && cur.temp_C != null && cur.temp_C !== "") {
                saveWeather({
                  description: WWO[cur.weatherCode] || "",
                  temperature: Number(cur.temp_C),
                  high: day && day.maxtempC != null ? Number(day.maxtempC) : null,
                  low: day && day.mintempC != null ? Number(day.mintempC) : null
                }, reqId);
              } else {
                weatherFailed(reqId);
              }
            });
          }
        });
      }

      /* ── 문장 선택 & 기록 ── */
      function clearGestureTimers() {
        if (ui.singleTimer) { clearTimeout(ui.singleTimer); ui.singleTimer = null; }
        if (ui.longTimer) { clearTimeout(ui.longTimer); ui.longTimer = null; }
      }
      function dailyId(visible) {
        if (!visible || !visible.length) return null;
        var today = localToday();
        var stored = store.daily[today];
        if (stored && visible.some(function (s) { return s.id === stored; })) return stored;
        var now = new Date();
        var pool = visible.filter(function (s) { return matchesMoment(s, now); });
        if (!pool.length) pool = visible;
        var hash = 0;
        for (var i = 0; i < today.length; i++) hash = (hash * 31 + today.charCodeAt(i)) >>> 0;
        return pool[hash % pool.length].id;
      }
      function ensureCurrent() {
        var list = sentences();
        var visible = visibleSentences(list);
        var today = localToday();
        var dId = dailyId(visible);
        if (dId && store.daily[today] !== dId) {
          store.daily[today] = dId;
          store.daily = pruneDaily(store.daily);
          saveStore();
        }
        if (ui.currentId == null) {
          if (dId) { ui.currentId = dId; ui.recent = [dId]; }
          else if (visible.length) { ui.currentId = visible[0].id; ui.recent = [ui.currentId]; }
          return;
        }
        var cur = currentSentence();
        if (!isVisibleSentence(cur)) {
          ui.currentId = visible.length ? visible[0].id : null;
        }
      }
      function bumpHintCount(toValue) {
        var next = toValue != null ? Math.max(store.hintCount, toValue) : (store.hintCount + 1);
        if (next > HINT_AUTO_LIMIT) next = HINT_AUTO_LIMIT;
        if (next !== store.hintCount) {
          store.hintCount = next;
          saveStore();
        }
      }
      function shouldShowHint() {
        return settings.showHint || store.hintCount < HINT_AUTO_LIMIT;
      }
      function pickNext(fromAuto) {
        clearGestureTimers();
        var list = sentences(), visible = visibleSentences(list);
        if (!visible.length) return;
        if (!fromAuto) bumpHintCount();
        if (ui.currentId != null) ui.historyStack.push(ui.currentId);
        if (ui.historyStack.length > 200) ui.historyStack = ui.historyStack.slice(-200);
        var recentSet = {};
        ui.recent.slice(-30).forEach(function (id) { recentSet[id] = true; });
        var now = new Date();
        var pool = visible.filter(function (s) { return s.id !== ui.currentId && !recentSet[s.id]; });
        if (!pool.length) pool = visible.filter(function (s) { return s.id !== ui.currentId; });
        if (!pool.length) pool = visible;
        var momentPool = pool.filter(function (s) { return matchesMoment(s, now); });
        if (momentPool.length) pool = momentPool;
        var cur = currentSentence();
        var other = cur ? pool.filter(function (s) { return s.author !== cur.author; }) : pool;
        var choices = other.length ? other : pool;
        var next = choices[Math.floor(Math.random() * choices.length)];
        if (!next) return;
        ui.recent = ui.recent.slice(-40).concat([next.id]);
        ui.currentId = next.id;
        render();
      }
      function goPrevious() {
        clearGestureTimers();
        while (ui.historyStack.length) {
          var prev = ui.historyStack.pop();
          if (prev === ui.currentId) continue;
          var found = findSentenceById(prev);
          if (isVisibleSentence(found)) {
            ui.currentId = prev;
            render();
            return;
          }
        }
      }
      function patchSentence(id, patch) {
        if (BUILTIN_MAP[id]) {
          var cur = store.builtinFlags[id] || {};
          var nextFav = patch.isFavorite != null ? !!patch.isFavorite : !!cur.fav;
          var nextHidden = patch.isHidden != null ? !!patch.isHidden : !!cur.hidden;
          if (nextFav || nextHidden) {
            store.builtinFlags[id] = { fav: nextFav, hidden: nextHidden };
          } else {
            delete store.builtinFlags[id];
          }
        } else {
          store.userSentences = store.userSentences.map(function (s) {
            return s.id === id ? extend({}, s, patch) : s;
          });
        }
        invalidateSentencesCache();
        saveStore();
      }

      /* ── 백업 / 복원 ── */
      function buildBackupPayload() {
        return {
          app: "munsi",
          schemaVersion: STORE_VERSION,
          exportedAt: new Date().toISOString(),
          data: {
            version: STORE_VERSION,
            settings: store.settings,
            builtinFlags: store.builtinFlags,
            userSentences: store.userSentences,
            logs: store.logs,
            daily: store.daily,
            hintCount: store.hintCount,
            seq: store.seq
          }
        };
      }
      function exportBackup() {
        var json = JSON.stringify(buildBackupPayload(), null, 2);
        ui.exportFallbackJson = "";
        try {
          var blob = new Blob([json], { type: "application/json" });
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url;
          a.download = "munsi-backup-" + localToday() + ".json";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
          ui.backupNotice = "백업 파일을 저장했어요.";
        } catch (e) {
          ui.exportFallbackJson = json;
          ui.backupNotice = "파일 다운로드가 지원되지 않아 아래에 백업 내용을 표시했어요.";
        }
        render();
      }
      function parseBackupJSON(text) {
        var parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== "object") throw new Error("invalid");
        var data = (parsed.app === "munsi" && parsed.data && typeof parsed.data === "object") ? parsed.data : parsed;
        if (!data || (data.logs == null && data.userSentences == null && data.builtinFlags == null && data.settings == null)) {
          throw new Error("missing");
        }
        return migrateStore(data);
      }
      function applyImport(mode) {
        if (!ui.importPreview) return;
        var incoming = ui.importPreview;
        if (mode === "replace") {
          var prevWeather = store.weatherCache;
          store = incoming;
          if (!store.weatherCache) store.weatherCache = prevWeather;
          settings = store.settings;
        } else {
          /* 합쳐서 불러오기 */
          var flagKey;
          for (flagKey in incoming.builtinFlags) {
            if (!Object.prototype.hasOwnProperty.call(incoming.builtinFlags, flagKey)) continue;
            var inf = incoming.builtinFlags[flagKey];
            var curf = store.builtinFlags[flagKey] || { fav: false, hidden: false };
            store.builtinFlags[flagKey] = { fav: curf.fav || inf.fav, hidden: curf.hidden || inf.hidden };
          }
          var seenU = {};
          store.userSentences.forEach(function (u) { seenU[u.id] = true; });
          incoming.userSentences.forEach(function (u) {
            if (!seenU[u.id]) {
              seenU[u.id] = true;
              store.userSentences.push(u);
            }
          });
          var seenL = {};
          store.logs.forEach(function (l) { seenL[l.id] = true; });
          incoming.logs.forEach(function (l) {
            if (!seenL[l.id]) {
              seenL[l.id] = true;
              store.logs.push(l);
            }
          });
          store.logs.sort(function (a, b) {
            if (a.date !== b.date) return a.date < b.date ? 1 : -1;
            return String(a.createdAt || "") < String(b.createdAt || "") ? 1 : -1;
          });
          store.seq = Math.max(store.seq, incoming.seq);
        }
        invalidateSentencesCache();
        ui.importPreview = null;
        ui.importError = "";
        ui.backupNotice = mode === "replace" ? "백업 파일로 덮어썼어요." : "백업 내용을 합쳐서 불러왔어요.";
        saveStore();
        render();
      }

      /* ── 공통 안내 배너 ── */
      function storageNoticeHTML() {
        if (!ui.storageError) return "";
        return '<div class="notice" role="alert"><div class="noticeRow">' +
          '<p class="noticeText">' + esc(ui.storageError) + "</p>" +
          '<button type="button" class="smallBtn" id="dismissStorageErr">닫기</button></div></div>';
      }
      function bindStorageNotice() {
        var btn = document.getElementById("dismissStorageErr");
        if (btn) btn.addEventListener("click", function () { ui.storageError = ""; render(); });
      }

      /* ── 렌더 ── */
      var app = document.getElementById("app");
      function render() {
        if (ui.autoTimer) { clearTimeout(ui.autoTimer); ui.autoTimer = null; }
        if (ui.clockTimer) { clearTimeout(ui.clockTimer); ui.clockTimer = null; }
        clearGestureTimers();
        ensureCurrent();
        if (!settings.seenOpening && ui.view === "frame") { renderOpening(); return; }
        if (ui.view === "frame") renderFrame();
        else if (ui.view === "panel") renderPanel();
        else if (ui.view === "logWrite") renderLogWrite();
        else if (ui.view === "logs") renderLogs();
        else if (ui.view === "sentences") renderSentences();
        else if (ui.view === "sentenceForm") renderSentenceForm();
      }

      /* ── 오프닝 (가이드 1장 브랜드 문장 + 8장 초대 문장) ── */
      function renderOpening() {
        app.innerHTML =
          '<div id="opening" role="button" tabindex="0" aria-label="문시 시작하기">' +
          '<p class="openingTitle">문학이 읽어주는 시간</p>' +
          '<p class="openingSub">모든 시간에는 이야기가 있다</p>' +
          '<p class="openingInvite">당신의 하루에 잠시 머물러 보세요</p></div>';
        var el = document.getElementById("opening");
        function start() {
          settings.seenOpening = true;
          store.settings = settings;
          saveStore();
          render();
        }
        el.addEventListener("click", start);
        el.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); start(); }
        });
      }

      /* ── 상단 줄 & 분/자정 기준 갱신 ── */
      function topLineHTML() {
        if (settings.topLineMode === "끄기") return "";
        var showClock = settings.topLineMode === "날씨+시계" || settings.topLineMode === "시계";
        var now = new Date();
        var html = '<div id="topLine">';
        if (showClock) html += '<p id="clock">' + esc(formatClock(now)) + "</p>";
        html += '<p id="dateLine">' + esc(dateLineText(now)) + "</p></div>";
        return html;
      }
      function dateLineText(now) {
        var s = formatDateLine(now);
        if (isWeatherModeOn()) {
          var w = weatherFrameText();
          if (w) s += " · " + w;
        }
        return s;
      }
      function updateTopLine() {
        var now = new Date();
        var c = document.getElementById("clock");
        if (c) {
          var nextClock = formatClock(now);
          if (c.textContent !== nextClock) c.textContent = nextClock;
        }
        var dl = document.getElementById("dateLine");
        if (dl) {
          var nextDateLine = dateLineText(now);
          if (dl.textContent !== nextDateLine) dl.textContent = nextDateLine;
        }
        var today = localToday(now);
        if (ui.renderedDate && ui.renderedDate !== today) {
          ui.renderedDate = today;
          ensureCurrent();
        }
      }
      function scheduleTopLineUpdate() {
        if (ui.clockTimer) { clearTimeout(ui.clockTimer); ui.clockTimer = null; }
        if (ui.view !== "frame" || settings.topLineMode === "끄기") return;
        var now = new Date();
        var showClock = settings.topLineMode === "날씨+시계" || settings.topLineMode === "시계";
        var delay;
        if (showClock) {
          delay = 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 50;
        } else {
          var nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
          delay = Math.min(60 * 60 * 1000, Math.max(1000, nextMidnight - now.getTime() + 100));
        }
        ui.clockTimer = setTimeout(function () {
          ui.clockTimer = null;
          if (ui.view !== "frame") return;
          updateTopLine();
          scheduleTopLineUpdate();
        }, delay);
      }

      /* ── 메인 액자 ── */
      function renderFrame() {
        var s = currentSentence();
        ui.renderedDate = localToday();
        var html = '<div id="frame" role="button" tabindex="0" aria-label="다음 문장. 길게 누르면 설정, 두 번 누르면 오늘의 기록">';
        html += topLineHTML();
        if (s) {
          var lines = frameLines(s);
          html += '<div id="sentenceBlock" style="top:' + settings.yPosition + '%">';
          html += '<p id="sentencePrimary" class="keep" style="font-size:' + settings.fontSize + 'px">' + esc(lines.primary) + "</p>";
          if (lines.secondary) {
            html += '<p id="sentenceSecondary" class="keep" style="font-size:' + Math.max(16, Math.round(settings.fontSize * 0.62)) + 'px">' + esc(lines.secondary) + "</p>";
          }
          if (settings.showAuthor && s.author) html += '<p id="sentenceAuthor">' + esc(s.author) + "</p>";
          if (settings.showSource && s.source) html += '<p id="sentenceSource">' + esc(s.source) + "</p>";
          if (s.isFavorite) html += '<div id="favDot"></div>';
          html += "</div>";
        } else {
          html += '<p id="emptyMsg">걸어둘 문장이 없어요.</p>';
        }
        if (shouldShowHint()) {
          html += '<p id="hint">누르면 다음 문장 · 길게 누르면 설정 · 두 번 누르면 기록</p>';
        }
        html += "</div>";
        app.innerHTML = html;

        var frame = document.getElementById("frame");
        var activePointerId = null;
        var startX = 0, startY = 0;
        var longFired = false, pointerCancelled = false;

        function cancelPointer() {
          if (ui.longTimer) { clearTimeout(ui.longTimer); ui.longTimer = null; }
          activePointerId = null;
          pointerCancelled = true;
        }
        frame.addEventListener("pointerdown", function (e) {
          if (e.button && e.button !== 0) return;
          if (activePointerId !== null) {
            cancelPointer();
            return;
          }
          activePointerId = e.pointerId != null ? e.pointerId : 0;
          startX = e.clientX || 0;
          startY = e.clientY || 0;
          longFired = false;
          pointerCancelled = false;
          if (ui.longTimer) clearTimeout(ui.longTimer);
          ui.longTimer = setTimeout(function () {
            ui.longTimer = null;
            longFired = true;
            activePointerId = null;
            bumpHintCount(HINT_AUTO_LIMIT);
            ui.view = "panel";
            render();
          }, 600);
        });
        frame.addEventListener("pointermove", function (e) {
          if (activePointerId === null) return;
          if (e.pointerId != null && e.pointerId !== activePointerId) return;
          var dx = (e.clientX || 0) - startX;
          var dy = (e.clientY || 0) - startY;
          if (dx * dx + dy * dy > 400) cancelPointer();
        });
        frame.addEventListener("pointerup", function (e) {
          if (ui.longTimer) { clearTimeout(ui.longTimer); ui.longTimer = null; }
          if (activePointerId !== null && e.pointerId != null && e.pointerId !== activePointerId) return;
          activePointerId = null;
          if (longFired) { longFired = false; return; }
          if (pointerCancelled) { pointerCancelled = false; return; }
          var now = Date.now();
          if (now - ui.lastTap < 350) {
            ui.lastTap = 0;
            if (ui.singleTimer) { clearTimeout(ui.singleTimer); ui.singleTimer = null; }
            bumpHintCount();
            ui.view = "logWrite";
            render();
            return;
          }
          ui.lastTap = now;
          if (ui.singleTimer) clearTimeout(ui.singleTimer);
          ui.singleTimer = setTimeout(function () {
            ui.singleTimer = null;
            if (ui.view === "frame") pickNext(false);
          }, 320);
        });
        frame.addEventListener("pointercancel", cancelPointer);
        frame.addEventListener("pointerleave", cancelPointer);
        frame.addEventListener("contextmenu", function (e) { e.preventDefault(); });

        scheduleTopLineUpdate();
        fetchWeather(false);
        if (settings.autoMinutes > 0) {
          ui.autoTimer = setTimeout(function () {
            ui.autoTimer = null;
            if (ui.view === "frame") pickNext(true);
          }, settings.autoMinutes * 60 * 1000);
        }
      }

      /* ── 설정 ── */
      function segHTML(groupLabel, options, current, attr) {
        var html = '<div class="seg" role="group" aria-label="' + esc(groupLabel) + '">';
        options.forEach(function (o) {
          html += '<button type="button" data-' + attr + '="' + esc(String(o.v)) + '" aria-pressed="' + (String(current) === String(o.v)) + '">' + esc(o.label) + "</button>";
        });
        return html + "</div>";
      }

      function renderPanel() {
        var s = currentSentence();
        var list = sentences();
        var visible = visibleSentences(list);
        var html = '<div class="page"><div class="pageHead"><p class="pageTitle">설정</p>' +
          '<button type="button" class="closeBtn" id="closePanel" aria-label="설정 닫기">닫기</button></div>';
        html += storageNoticeHTML();
        if (s) {
          var lines = frameLines(s);
          html += '<section aria-label="지금 문장" class="section">' +
            '<p class="keep quotePreview">' + esc(lines.primary) + "</p>";
          if (lines.secondary) html += '<p class="keep quotePreviewSub">' + esc(lines.secondary) + "</p>";
          html += '<div class="chipRow">' +
            '<button type="button" class="chipBtn" id="pFav">' + (s.isFavorite ? "즐겨찾기 해제" : "즐겨찾기") + "</button>" +
            '<button type="button" class="chipBtn" id="pHide">이 문장 숨기기</button>' +
            '<button type="button" class="chipBtn" id="pLog">오늘의 기록 쓰기</button>';
          var dId = dailyId(visible);
          if (dId && dId !== s.id) html += '<button type="button" class="chipBtn" id="pDaily">오늘의 문장 보기</button>';
          html += "</div></section>";
        }
        html += '<section aria-label="화면 설정" class="sectionLg">' +
          '<div class="field"><label class="fieldLabel" for="fontSize">글자 크기</label>' +
          '<div class="sliderRow"><input id="fontSize" type="range" min="18" max="52" step="1" value="' + settings.fontSize + '" aria-label="글자 크기"/>' +
          '<span class="sliderVal" id="fontSizeVal">' + settings.fontSize + "</span></div></div>" +
          '<div class="field"><p class="fieldLabel">문장 위치</p>' +
          '<div class="seg" role="group" aria-label="문장 위치 고르기">' +
          '<button type="button" data-ypos="20" aria-pressed="' + (settings.yPosition === 20) + '">위쪽</button>' +
          '<button type="button" data-ypos="46" aria-pressed="' + (settings.yPosition === 46) + '">가운데</button>' +
          '<button type="button" data-ypos="70" aria-pressed="' + (settings.yPosition === 70) + '">아래쪽</button></div>' +
          '<div class="stepRow">' +
          '<button type="button" class="stepBtn" id="yUp">위로 올리기</button>' +
          '<span class="stepVal" id="yPosVal">' + settings.yPosition + "%</span>" +
          '<button type="button" class="stepBtn" id="yDown">아래로 내리기</button></div>' +
          '<p class="note">5%씩 위아래로 조절해요.</p></div>' +
          '<button type="button" class="rowBtn" id="tAuthor" aria-pressed="' + settings.showAuthor + '"><span>작가 표시</span><span class="sub">' + (settings.showAuthor ? "켜짐" : "꺼짐") + "</span></button>" +
          '<button type="button" class="rowBtn" id="tSource" aria-pressed="' + settings.showSource + '"><span>출처 표시</span><span class="sub">' + (settings.showSource ? "켜짐" : "꺼짐") + "</span></button>" +
          '<button type="button" class="rowBtn" id="tHint" aria-pressed="' + settings.showHint + '"><span>조작 안내</span><span class="sub">' + (settings.showHint ? "항상 표시" : "꺼짐") + "</span></button>" +
          '<div class="field"><p class="fieldLabel">문장 본문</p>' +
          segHTML("문장 본문 고르기", [{ v: "ORIGINAL", label: "원문" }, { v: "MUNSI", label: "번역" }, { v: "BOTH", label: "원문 + 번역" }], settings.displayMode, "mode") +
          '<p class="note">원문이 없으면 번역만 나와요.</p></div>';
        if (ALL_CATEGORIES.length > 1) {
          html += '<div class="field"><p class="fieldLabel">문장 묶음</p><div class="seg" role="group" aria-label="문장 묶음 고르기">';
          ALL_CATEGORIES.forEach(function (cat) {
            var onCat = settings.selectedCategories.indexOf(cat) !== -1;
            html += '<button type="button" data-cat="' + esc(cat) + '" aria-pressed="' + onCat + '">' + esc(cat) + "</button>";
          });
          html += '</div><p class="note">최소 하나는 선택해 두어야 해요.</p></div>';
        }
        html += '<div class="field"><p class="fieldLabel">나올 사람</p><div class="seg" role="group" aria-label="나올 사람 고르기">';
        ALL_AUTHORS.forEach(function (a) {
          var on = settings.selectedAuthors.indexOf(a) !== -1;
          html += '<button type="button" data-author="' + esc(a) + '" aria-pressed="' + on + '">' + esc(a) + "</button>";
        });
        html += '</div><p class="note">최소 한 명은 선택해 두어야 해요.</p></div>' +
          '<div class="field"><p class="fieldLabel">맨 위 줄</p>' +
          segHTML("맨 위 줄 고르기", [{ v: "시계", label: "시계" }, { v: "날씨+시계", label: "날씨+시계" }, { v: "날씨", label: "날씨" }, { v: "끄기", label: "끄기" }], settings.topLineMode, "top");
        if (isWeatherModeOn()) {
          var loc = settings.weatherLocation;
          html += '<div class="locationRow"><label class="srOnly" for="weatherLocSelect">날씨 지역</label>' +
            '<select id="weatherLocSelect" aria-label="날씨 지역">';
          WEATHER_LOCATIONS.forEach(function (p) {
            html += '<option value="' + esc(p.key) + '"' + (loc.key === p.key ? " selected" : "") + ">" + esc(p.name) + "</option>";
          });
          html += '<option value="custom"' + (loc.key === "custom" ? " selected" : "") + ">직접 좌표 입력</option></select></div>";
          if (loc.key === "custom") {
            html += '<div class="coordRow">' +
              '<input type="text" id="locName" placeholder="지역 이름" maxlength="30" value="' + esc(loc.name) + '" aria-label="지역 이름"/>' +
              '<input type="number" id="locLat" step="0.0001" placeholder="위도" value="' + esc(String(loc.lat)) + '" aria-label="위도"/>' +
              '<input type="number" id="locLon" step="0.0001" placeholder="경도" value="' + esc(String(loc.lon)) + '" aria-label="경도"/>' +
              '</div><div class="chipRowSm"><button type="button" class="chipBtn" id="locApply">좌표 적용</button></div>';
          }
          html += '<p class="note">' + esc(weatherPanelStatus()) + "</p>";
          var wc = store.weatherCache;
          if (wc && wc.fetchedAt) html += '<p class="note">마지막 갱신 — ' + esc(formatFetchedAt(wc.fetchedAt)) + "</p>";
          html += '<div class="chipRowSm"><button type="button" class="chipBtn" id="wRetry">날씨 다시 불러오기</button></div>';
        }
        html += '</div><div class="field"><p class="fieldLabel">자동 전환</p>' +
          segHTML("자동 전환 간격", [{ v: 0, label: "끄기" }, { v: 1, label: "1분" }, { v: 5, label: "5분" }, { v: 10, label: "10분" }], settings.autoMinutes, "auto") +
          "</div></section>" +
          '<section aria-label="기록과 문장" class="sectionSm">' +
          '<button type="button" class="rowBtn" id="goLogs"><span>명상록</span><span class="sub">쌓인 기록 보기</span></button>' +
          '<button type="button" class="rowBtn" id="goSentences"><span>문장 목록</span><span class="sub">즐겨찾기 · 숨김 관리</span></button>' +
          '<button type="button" class="rowBtn" id="goAdd"><span>문장 더하기</span><span class="sub">내 문장 걸기</span></button>' +
          "</section>" +
          '<section aria-label="백업과 복원" class="sectionSm"><div class="field">' +
          '<p class="fieldLabel">백업과 복원</p>' +
          '<p class="note">명상록과 내가 더한 문장을 JSON 파일로 저장하거나 불러와요.</p>' +
          '<div class="chipRowSm">' +
          '<button type="button" class="chipBtn" id="btnExport">JSON으로 내보내기</button>' +
          '<button type="button" class="chipBtn" id="btnImport">JSON에서 불러오기</button>' +
          '<input type="file" id="importFile" class="fileInput" accept="application/json,.json" aria-label="백업 JSON 파일 선택"/>' +
          "</div>";
        if (ui.backupNotice) html += '<p class="note">' + esc(ui.backupNotice) + "</p>";
        if (ui.importError) html += '<p class="formError">' + esc(ui.importError) + "</p>";
        if (ui.exportFallbackJson) {
          html += '<textarea rows="5" readonly class="formControl" aria-label="백업 JSON 내용">' + esc(ui.exportFallbackJson) + "</textarea>";
        }
        if (ui.importPreview) {
          html += '<div class="backupBox">' +
            '<p class="backupText">명상록 ' + ui.importPreview.logs.length + "개 · 내가 더한 문장 " + ui.importPreview.userSentences.length + "개를 찾았어요.</p>" +
            '<div class="chipRowSm">' +
            '<button type="button" class="chipBtn primaryChip" id="importMerge">합쳐서 불러오기</button>' +
            '<button type="button" class="chipBtn" id="importReplace">덮어쓰기</button>' +
            '<button type="button" class="chipBtn" id="importCancel">취소</button>' +
            "</div></div>";
        }
        html += "</div></section></div>";
        app.innerHTML = html;
        bindStorageNotice();

        function apply() { store.settings = settings; saveStore(); }
        document.getElementById("closePanel").addEventListener("click", function () {
          ui.importPreview = null; ui.importError = ""; ui.backupNotice = ""; ui.exportFallbackJson = "";
          ui.view = "frame";
          render();
        });
        var wRetryBtn = document.getElementById("wRetry");
        if (wRetryBtn) wRetryBtn.addEventListener("click", function () {
          weatherFails = 0;
          fetchWeather(true);
          render();
        });
        var locSelect = document.getElementById("weatherLocSelect");
        if (locSelect) locSelect.addEventListener("change", function () {
          var val = locSelect.value;
          if (val === "custom") {
            settings.weatherLocation = {
              key: "custom",
              name: settings.weatherLocation.name || "직접 설정",
              lat: settings.weatherLocation.lat,
              lon: settings.weatherLocation.lon,
              wttr: settings.weatherLocation.lat.toFixed(4) + "," + settings.weatherLocation.lon.toFixed(4)
            };
            apply();
            render();
          } else {
            var preset = findWeatherPreset(val);
            if (preset) {
              settings.weatherLocation = extend({}, preset);
              store.weatherCache = null;
              apply();
              fetchWeather(true);
              render();
            }
          }
        });
        var locApply = document.getElementById("locApply");
        if (locApply) locApply.addEventListener("click", function () {
          var name = document.getElementById("locName").value.trim() || "직접 설정";
          var lat = clampFloat(document.getElementById("locLat").value, -90, 90, settings.weatherLocation.lat);
          var lon = clampFloat(document.getElementById("locLon").value, -180, 180, settings.weatherLocation.lon);
          settings.weatherLocation = {
            key: "custom",
            name: name.slice(0, 30),
            lat: lat,
            lon: lon,
            wttr: lat.toFixed(4) + "," + lon.toFixed(4)
          };
          store.weatherCache = null;
          apply();
          fetchWeather(true);
          render();
        });
        if (s) {
          document.getElementById("pFav").addEventListener("click", function () { patchSentence(s.id, { isFavorite: !s.isFavorite }); render(); });
          document.getElementById("pHide").addEventListener("click", function () { patchSentence(s.id, { isHidden: true }); ui.view = "frame"; render(); });
          document.getElementById("pLog").addEventListener("click", function () { ui.view = "logWrite"; render(); });
          var pd = document.getElementById("pDaily");
          if (pd) pd.addEventListener("click", function () {
            var vis2 = visibleSentences(sentences());
            var nextDaily = dailyId(vis2);
            if (nextDaily) ui.currentId = nextDaily;
            ui.view = "frame";
            render();
          });
        }
        var fs = document.getElementById("fontSize");
        fs.addEventListener("input", function () {
          settings.fontSize = clampInt(fs.value, 18, 52, settings.fontSize);
          document.getElementById("fontSizeVal").textContent = String(settings.fontSize);
          apply();
        });
        function setYPosition(v) {
          settings.yPosition = clampInt(v, 10, 85, settings.yPosition);
          document.getElementById("yPosVal").textContent = settings.yPosition + "%";
          Array.prototype.forEach.call(app.querySelectorAll("[data-ypos]"), function (b) {
            b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-ypos")) === settings.yPosition));
          });
          apply();
        }
        Array.prototype.forEach.call(app.querySelectorAll("[data-ypos]"), function (b) {
          b.addEventListener("click", function () { setYPosition(Number(b.getAttribute("data-ypos"))); });
        });
        document.getElementById("yUp").addEventListener("click", function () { setYPosition(settings.yPosition - 5); });
        document.getElementById("yDown").addEventListener("click", function () { setYPosition(settings.yPosition + 5); });
        document.getElementById("tAuthor").addEventListener("click", function () { settings.showAuthor = !settings.showAuthor; apply(); render(); });
        document.getElementById("tSource").addEventListener("click", function () { settings.showSource = !settings.showSource; apply(); render(); });
        document.getElementById("tHint").addEventListener("click", function () {
          settings.showHint = !settings.showHint;
          if (!settings.showHint) store.hintCount = HINT_AUTO_LIMIT;
          apply();
          render();
        });
        Array.prototype.forEach.call(app.querySelectorAll("[data-mode]"), function (b) {
          b.addEventListener("click", function () { settings.displayMode = b.getAttribute("data-mode"); apply(); render(); });
        });
        Array.prototype.forEach.call(app.querySelectorAll("[data-cat]"), function (b) {
          b.addEventListener("click", function () {
            var cat = b.getAttribute("data-cat"), idx = settings.selectedCategories.indexOf(cat);
            if (idx !== -1) { if (settings.selectedCategories.length <= 1) return; settings.selectedCategories.splice(idx, 1); }
            else settings.selectedCategories.push(cat);
            apply();
            render();
          });
        });
        Array.prototype.forEach.call(app.querySelectorAll("[data-author]"), function (b) {
          b.addEventListener("click", function () {
            var a = b.getAttribute("data-author"), idx = settings.selectedAuthors.indexOf(a);
            if (idx !== -1) { if (settings.selectedAuthors.length <= 1) return; settings.selectedAuthors.splice(idx, 1); }
            else settings.selectedAuthors.push(a);
            apply();
            render();
          });
        });
        Array.prototype.forEach.call(app.querySelectorAll("[data-top]"), function (b) {
          b.addEventListener("click", function () {
            settings.topLineMode = b.getAttribute("data-top");
            apply();
            fetchWeather(false);
            render();
          });
        });
        Array.prototype.forEach.call(app.querySelectorAll("[data-auto]"), function (b) {
          b.addEventListener("click", function () { settings.autoMinutes = Number(b.getAttribute("data-auto")); apply(); render(); });
        });
        document.getElementById("goLogs").addEventListener("click", function () { ui.view = "logs"; render(); });
        document.getElementById("goSentences").addEventListener("click", function () { ui.view = "sentences"; render(); });
        document.getElementById("goAdd").addEventListener("click", function () {
          ui.editingSentence = null;
          ui.formReturnView = "panel";
          ui.view = "sentenceForm";
          render();
        });
        document.getElementById("btnExport").addEventListener("click", exportBackup);
        var fileInput = document.getElementById("importFile");
        document.getElementById("btnImport").addEventListener("click", function () {
          ui.importError = "";
          ui.backupNotice = "";
          fileInput.value = "";
          fileInput.click();
        });
        fileInput.addEventListener("change", function () {
          var file = fileInput.files && fileInput.files[0];
          if (!file) return;
          var reader = new FileReader();
          reader.onload = function () {
            try {
              ui.importPreview = parseBackupJSON(String(reader.result || ""));
              ui.importError = "";
            } catch (e) {
              ui.importPreview = null;
              ui.importError = "올바른 문시 백업 파일이 아니에요.";
            }
            render();
          };
          reader.onerror = function () {
            ui.importPreview = null;
            ui.importError = "파일을 읽지 못했어요.";
            render();
          };
          reader.readAsText(file);
        });
        var mergeBtn = document.getElementById("importMerge");
        if (mergeBtn) mergeBtn.addEventListener("click", function () { applyImport("merge"); });
        var replaceBtn = document.getElementById("importReplace");
        if (replaceBtn) replaceBtn.addEventListener("click", function () { applyImport("replace"); });
        var cancelImportBtn = document.getElementById("importCancel");
        if (cancelImportBtn) cancelImportBtn.addEventListener("click", function () { ui.importPreview = null; ui.importError = ""; render(); });
      }

      /* ── 명상록 쓰기 ── */
      function renderLogWrite() {
        var s = currentSentence(), today = localToday();
        ui.logDraftWeather = null;
        var html = '<div class="page"><div class="pageHead"><p class="pageDate">' + esc(formatDate(today)) + "</p>" +
          '<button type="button" class="closeBtn" id="closeLog" aria-label="기록 닫기">닫기</button></div>' +
          storageNoticeHTML() +
          '<p class="logIntro">문장은 켜켜이 쌓여 우리를 완성합니다</p>';
        if (s) {
          html += '<p class="keep logQuote">' + esc(s.content) +
            (s.author ? '<span class="logQuoteAuthor">' + esc(s.author) + "</span>" : "") + "</p>";
        }
        html += '<p class="logPrompt">오늘은 어떠세요</p>' +
          '<div class="seg" role="group" aria-label="오늘의 결">';
        WEATHERS.forEach(function (w) {
          html += '<button type="button" data-vibe="' + esc(w) + '" aria-pressed="false">' + esc(w) + "</button>";
        });
        html += '</div><label class="srOnly" for="logNote">오늘의 메모</label>' +
          '<textarea id="logNote" maxlength="2000" rows="5" placeholder="오늘을 어떻게 남길까요" class="logNoteInput"></textarea>' +
          '<p id="logError" class="formError"></p>' +
          '<button type="button" class="primaryBtn logSaveBtn" id="saveLog">남기기</button></div>';
        app.innerHTML = html;
        bindStorageNotice();

        document.getElementById("closeLog").addEventListener("click", function () { ui.view = "frame"; render(); });
        Array.prototype.forEach.call(app.querySelectorAll("[data-vibe]"), function (b) {
          b.addEventListener("click", function () {
            var w = b.getAttribute("data-vibe");
            ui.logDraftWeather = ui.logDraftWeather === w ? null : w;
            document.getElementById("logError").textContent = "";
            Array.prototype.forEach.call(app.querySelectorAll("[data-vibe]"), function (x) {
              x.setAttribute("aria-pressed", String(x.getAttribute("data-vibe") === ui.logDraftWeather));
            });
          });
        });
        document.getElementById("saveLog").addEventListener("click", function () {
          var note = document.getElementById("logNote").value.trim();
          if (!ui.logDraftWeather && !note) {
            document.getElementById("logError").textContent = "오늘의 결을 고르거나 메모를 남겨 주세요.";
            return;
          }
          var cur = currentSentence();
          store.seq += 1;
          store.logs.unshift({
            id: "l:" + store.seq,
            date: today,
            sentenceId: cur ? cur.id : null,
            sentenceSnapshot: cur ? cur.content : "",
            authorSnapshot: cur ? cur.author : "",
            weatherVibe: ui.logDraftWeather,
            userNote: note,
            createdAt: new Date().toISOString()
          });
          saveStore();
          ui.view = "logs";
          render();
        });
      }

      /* ── 명상록 목록 (섹션별 고유 편집 상태 & 이벤트 위임) ── */
      function renderLogs() {
        var today = localToday(), md = today.slice(5), yr = today.slice(0, 4);
        var anniversaries = store.logs.filter(function (l) { return l.date.slice(5) === md && l.date.slice(0, 4) !== yr; });

        function logHTML(log, section) {
          var isEditing = ui.editingLogId === log.id && ui.editingLogSection === section;
          var isConfirming = ui.confirmLogId === log.id && ui.confirmLogSection === section;
          var noteInputId = "editNote-" + section + "-" + esc(log.id);
          var h = '<article class="logItem" data-log-id="' + esc(log.id) + '" data-log-sec="' + esc(section) + '">' +
            '<div class="logMeta"><p class="logMetaText">' + esc(formatDate(log.date)) + "</p>" +
            (log.weatherVibe ? '<p class="logMetaText">' + esc(log.weatherVibe) + "</p>" : "") + "</div>";
          if (log.sentenceSnapshot) {
            h += '<p class="keep logSentence">' + esc(log.sentenceSnapshot) +
              (log.authorSnapshot ? '<span class="logAuthor">' + esc(log.authorSnapshot) + "</span>" : "") + "</p>";
          }
          if (log.userNote) h += '<p class="logBody">' + esc(log.userNote) + "</p>";
          if (isEditing) {
            h += '<div class="logEditBox" data-edit-box="1"><div class="seg" role="group" aria-label="오늘의 결 고치기">';
            WEATHERS.forEach(function (w) {
              h += '<button type="button" data-editvibe="' + esc(w) + '" aria-pressed="' + (ui.editVibe === w) + '">' + esc(w) + "</button>";
            });
            h += '</div><label class="srOnly" for="' + noteInputId + '">메모 고치기</label>' +
              '<textarea id="' + noteInputId + '" data-edit-note="1" maxlength="2000" rows="4" class="logEditNote">' + esc(log.userNote) + "</textarea>" +
              '<p class="formError" data-edit-err="1"></p>' +
              '<div class="chipRowSm">' +
              '<button type="button" class="chipBtn primaryChip" data-edit-save="1">저장</button>' +
              '<button type="button" class="chipBtn" data-edit-cancel="1">취소</button></div></div>';
          } else {
            h += '<div class="logActions">' +
              '<button type="button" class="smallBtn" data-editlog="' + esc(log.id) + '" data-sec="' + esc(section) + '">고치기</button>';
            if (isConfirming) {
              h += '<span class="confirmText">정말 지울까요?</span>' +
                '<button type="button" class="smallBtn strong" data-dellog="' + esc(log.id) + '">지우기</button>' +
                '<button type="button" class="smallBtn" data-cancellog="1">취소</button>';
            } else {
              h += '<button type="button" class="smallBtn" data-asklog="' + esc(log.id) + '" data-sec="' + esc(section) + '">지우기</button>';
            }
            h += "</div>";
          }
          return h + "</article>";
        }

        var html = '<div class="page" id="logsPage"><div class="pageHead"><p class="pageTitle">명상록</p>' +
          '<button type="button" class="closeBtn" id="closeLogs" aria-label="명상록 닫기">닫기</button></div>' +
          storageNoticeHTML() +
          '<p class="logListIntro">문장은 켜켜이 쌓여 우리를 완성합니다</p>';
        if (!store.logs.length) {
          html += '<p class="emptyState">아직 쌓인 기록이 없어요.<br/>액자에서 두 번 누르면 오늘을 남길 수 있어요.</p>';
        } else {
          if (anniversaries.length) {
            html += '<section aria-label="같은 날의 기록" class="sectionSm"><p class="anniversaryTitle">같은 날의 기록이 다시 찾아옵니다</p>' +
              anniversaries.map(function (l) { return logHTML(l, "anniversary"); }).join("") + "</section>";
          }
          html += '<section aria-label="모든 기록">' +
            store.logs.map(function (l) { return logHTML(l, "all"); }).join("") + "</section>";
        }
        html += "</div>";
        app.innerHTML = html;
        bindStorageNotice();

        var page = document.getElementById("logsPage");
        page.addEventListener("click", function (e) {
          var t = e.target;
          if (t && t.id === "closeLogs") {
            ui.view = "frame";
            ui.editingLogId = null;
            ui.editingLogSection = null;
            ui.confirmLogId = null;
            ui.confirmLogSection = null;
            render();
            return;
          }
          var btn = closestAttr(t, "data-editlog");
          if (btn) {
            var id = btn.getAttribute("data-editlog");
            var sec = btn.getAttribute("data-sec");
            var log = store.logs.filter(function (l) { return l.id === id; })[0];
            ui.editingLogId = id;
            ui.editingLogSection = sec;
            ui.editVibe = log ? log.weatherVibe : null;
            ui.confirmLogId = null;
            ui.confirmLogSection = null;
            render();
            return;
          }
          btn = closestAttr(t, "data-asklog");
          if (btn) {
            ui.confirmLogId = btn.getAttribute("data-asklog");
            ui.confirmLogSection = btn.getAttribute("data-sec");
            ui.editingLogId = null;
            ui.editingLogSection = null;
            render();
            return;
          }
          btn = closestAttr(t, "data-cancellog");
          if (btn) {
            ui.confirmLogId = null;
            ui.confirmLogSection = null;
            render();
            return;
          }
          btn = closestAttr(t, "data-dellog");
          if (btn) {
            var delId = btn.getAttribute("data-dellog");
            store.logs = store.logs.filter(function (l) { return l.id !== delId; });
            ui.confirmLogId = null;
            ui.confirmLogSection = null;
            saveStore();
            render();
            return;
          }
          btn = closestAttr(t, "data-editvibe");
          if (btn) {
            var w = btn.getAttribute("data-editvibe");
            ui.editVibe = ui.editVibe === w ? null : w;
            var box = closestAttr(btn, "data-edit-box");
            if (box) {
              Array.prototype.forEach.call(box.querySelectorAll("[data-editvibe]"), function (x) {
                x.setAttribute("aria-pressed", String(x.getAttribute("data-editvibe") === ui.editVibe));
              });
              var errEl = box.querySelector("[data-edit-err]");
              if (errEl) errEl.textContent = "";
            }
            return;
          }
          btn = closestAttr(t, "data-edit-save");
          if (btn) {
            var editBox = closestAttr(btn, "data-edit-box");
            var noteEl = editBox ? editBox.querySelector("[data-edit-note]") : null;
            var note = noteEl ? noteEl.value.trim() : "";
            if (!ui.editVibe && !note) {
              var errNode = editBox ? editBox.querySelector("[data-edit-err]") : null;
              if (errNode) errNode.textContent = "오늘의 결을 고르거나 메모를 남겨 주세요.";
              return;
            }
            store.logs = store.logs.map(function (l) {
              return l.id === ui.editingLogId ? extend({}, l, { weatherVibe: ui.editVibe, userNote: note }) : l;
            });
            ui.editingLogId = null;
            ui.editingLogSection = null;
            saveStore();
            render();
            return;
          }
          btn = closestAttr(t, "data-edit-cancel");
          if (btn) {
            ui.editingLogId = null;
            ui.editingLogSection = null;
            render();
          }
        });
      }

      /* ── 문장 목록 (이벤트 위임 + 부분 갱신으로 스크롤 유지) ── */
      function matchesListFilter(s, filter) {
        if (filter === "fav") return !!s.isFavorite;
        if (filter === "hidden") return !!s.isHidden;
        if (filter === "mine") return s.sourceType !== "BUILTIN";
        return true;
      }
      function sentenceItemHTML(s) {
        var filterEnabled = isSentenceFilterEnabled(s);
        var metaParts = [s.author, s.source].filter(Boolean);
        if (s.sourceType !== "BUILTIN") metaParts.push("내가 더한 문장");
        if (s.isFavorite) metaParts.push("즐겨찾기");
        if (s.isHidden) metaParts.push("숨김");
        if (!s.isHidden && !filterEnabled) metaParts.push("나올 사람 꺼짐");

        var h = '<article class="sentenceItem" data-sid="' + esc(s.id) + '">' +
          '<p class="keep sentenceContent' + (s.isHidden ? " isHidden" : "") + '">' + esc(s.content) + "</p>" +
          '<p class="sentenceMeta">' + esc(metaParts.join(" · ")) + "</p>" +
          '<div class="sentenceActions">';
        if (!s.isHidden) {
          if (filterEnabled) {
            h += '<button type="button" class="smallBtn mainAction" data-show="' + esc(s.id) + '">액자에 걸기</button>';
          } else {
            h += '<button type="button" class="smallBtn mainAction" data-enable-show="' + esc(s.id) + '">켜고 액자에 걸기</button>';
          }
        }
        h += '<button type="button" class="smallBtn" data-fav="' + esc(s.id) + '">' + (s.isFavorite ? "즐겨찾기 해제" : "즐겨찾기") + "</button>" +
          '<button type="button" class="smallBtn" data-hide="' + esc(s.id) + '">' + (s.isHidden ? "보이기" : "숨기기") + "</button>";
        if (s.sourceType !== "BUILTIN") {
          h += '<button type="button" class="smallBtn" data-edit="' + esc(s.id) + '">고치기</button>';
          if (ui.confirmSentenceId === s.id) {
            h += '<span class="confirmText">정말 지울까요?</span>' +
              '<button type="button" class="smallBtn strong" data-del="' + esc(s.id) + '">지우기</button>' +
              '<button type="button" class="smallBtn" data-cancel="1">취소</button>';
          } else {
            h += '<button type="button" class="smallBtn" data-ask="' + esc(s.id) + '">지우기</button>';
          }
        }
        return h + "</div></article>";
      }

      function renderSentences() {
        var list = sentences();
        var filtered = list.filter(function (s) { return matchesListFilter(s, ui.listFilter); });
        var html = '<div class="page" id="sentencesPage"><div class="pageHead"><p class="pageTitle">문장 목록</p>' +
          '<button type="button" class="closeBtn" id="closeList" aria-label="문장 목록 닫기">닫기</button></div>' +
          storageNoticeHTML() +
          '<div class="seg filterBar" role="group" aria-label="문장 거르기">';
        [["all", "전체 " + list.length], ["fav", "즐겨찾기"], ["hidden", "숨긴 문장"], ["mine", "내가 더한 문장"]].forEach(function (o) {
          html += '<button type="button" data-filter="' + o[0] + '" aria-pressed="' + (ui.listFilter === o[0]) + '">' + esc(o[1]) + "</button>";
        });
        html += '<button type="button" data-add="1" aria-pressed="false">문장 더하기</button></div>' +
          '<div id="sentenceList">';
        if (!filtered.length) {
          html += '<p class="emptyStateSm">해당하는 문장이 없어요.</p>';
        } else {
          html += filtered.map(sentenceItemHTML).join("");
        }
        html += "</div></div>";
        app.innerHTML = html;
        bindStorageNotice();

        var page = document.getElementById("sentencesPage");
        var listWrap = document.getElementById("sentenceList");

        function updateSentenceNode(id) {
          if (ui.storageError && !document.getElementById("dismissStorageErr")) {
            var y = window.scrollY || document.documentElement.scrollTop || 0;
            render();
            if (window.scrollTo) window.scrollTo(0, y);
            return;
          }
          var article = listWrap.querySelector('[data-sid="' + id.replace(/"/g, '\\"') + '"]');
          var updated = findSentenceById(id);
          if (!article) return;
          if (!updated || !matchesListFilter(updated, ui.listFilter)) {
            article.parentNode.removeChild(article);
            if (!listWrap.querySelector(".sentenceItem")) {
              listWrap.innerHTML = '<p class="emptyStateSm">해당하는 문장이 없어요.</p>';
            }
          } else {
            var tmp = document.createElement("div");
            tmp.innerHTML = sentenceItemHTML(updated);
            if (tmp.firstChild) article.parentNode.replaceChild(tmp.firstChild, article);
          }
          var allBtn = page.querySelector('[data-filter="all"]');
          if (allBtn) allBtn.textContent = "전체 " + sentences().length;
        }

        page.addEventListener("click", function (e) {
          var t = e.target;
          if (t && t.id === "closeList") {
            ui.view = "frame";
            ui.confirmSentenceId = null;
            render();
            return;
          }
          var btn = closestAttr(t, "data-filter");
          if (btn) {
            ui.listFilter = btn.getAttribute("data-filter");
            ui.confirmSentenceId = null;
            render();
            return;
          }
          btn = closestAttr(t, "data-add");
          if (btn) {
            ui.editingSentence = null;
            ui.formReturnView = "sentences";
            ui.view = "sentenceForm";
            render();
            return;
          }
          btn = closestAttr(t, "data-show");
          if (btn) {
            var sid = btn.getAttribute("data-show");
            ui.currentId = sid;
            ui.recent = ui.recent.slice(-40).concat([sid]);
            ui.view = "frame";
            render();
            return;
          }
          btn = closestAttr(t, "data-enable-show");
          if (btn) {
            var enableSid = btn.getAttribute("data-enable-show");
            var targetS = findSentenceById(enableSid);
            if (targetS && targetS.sourceType === "BUILTIN") {
              if (targetS.author && settings.selectedAuthors.indexOf(targetS.author) === -1) {
                settings.selectedAuthors.push(targetS.author);
              }
              if (targetS.category && settings.selectedCategories.indexOf(targetS.category) === -1) {
                settings.selectedCategories.push(targetS.category);
              }
              store.settings = settings;
              saveStore();
              ui.currentId = targetS.id;
              ui.recent = ui.recent.slice(-40).concat([targetS.id]);
              ui.view = "frame";
              render();
            }
            return;
          }
          btn = closestAttr(t, "data-fav");
          if (btn) {
            var favId = btn.getAttribute("data-fav");
            var favS = findSentenceById(favId);
            if (favS) {
              patchSentence(favS.id, { isFavorite: !favS.isFavorite });
              updateSentenceNode(favS.id);
            }
            return;
          }
          btn = closestAttr(t, "data-hide");
          if (btn) {
            var hideId = btn.getAttribute("data-hide");
            var hideS = findSentenceById(hideId);
            if (hideS) {
              patchSentence(hideS.id, { isHidden: !hideS.isHidden });
              updateSentenceNode(hideS.id);
            }
            return;
          }
          btn = closestAttr(t, "data-edit");
          if (btn) {
            ui.editingSentence = findSentenceById(btn.getAttribute("data-edit"));
            ui.formReturnView = "sentences";
            ui.view = "sentenceForm";
            render();
            return;
          }
          btn = closestAttr(t, "data-ask");
          if (btn) {
            var prevConfirm = ui.confirmSentenceId;
            ui.confirmSentenceId = btn.getAttribute("data-ask");
            if (prevConfirm && prevConfirm !== ui.confirmSentenceId) updateSentenceNode(prevConfirm);
            updateSentenceNode(ui.confirmSentenceId);
            return;
          }
          btn = closestAttr(t, "data-cancel");
          if (btn) {
            var cancelId = ui.confirmSentenceId;
            ui.confirmSentenceId = null;
            if (cancelId) updateSentenceNode(cancelId);
            return;
          }
          btn = closestAttr(t, "data-del");
          if (btn) {
            var delId = btn.getAttribute("data-del");
            store.userSentences = store.userSentences.filter(function (u) { return u.id !== delId; });
            invalidateSentencesCache();
            ui.confirmSentenceId = null;
            saveStore();
            updateSentenceNode(delId);
          }
        });
      }

      /* ── 문장 더하기 / 고치기 ── */
      function renderSentenceForm() {
        var e = ui.editingSentence;
        var html = '<div class="page"><div class="pageHead"><p class="pageTitle">' + (e ? "문장 고치기" : "문장 더하기") + "</p>" +
          '<button type="button" class="closeBtn" id="closeForm" aria-label="문장 입력 닫기">닫기</button></div>' +
          storageNoticeHTML() +
          '<label for="fContent" class="formLabel formLabelFirst">문장</label>' +
          '<textarea id="fContent" maxlength="500" rows="4" class="formControl">' + esc(e ? e.content : "") + "</textarea>" +
          '<label for="fAuthor" class="formLabel">작가</label>' +
          '<input type="text" id="fAuthor" maxlength="60" value="' + esc(e ? e.author : "") + '" class="formControl"/>' +
          '<label for="fSource" class="formLabel">출처</label>' +
          '<input type="text" id="fSource" maxlength="80" value="' + esc(e ? e.source : "") + '" class="formControl"/>' +
          '<p id="formError" class="formError"></p>' +
          '<button type="button" class="primaryBtn formSubmit" id="submitForm">' + (e ? "고치기" : "걸기") + "</button></div>";
        app.innerHTML = html;
        bindStorageNotice();

        document.getElementById("closeForm").addEventListener("click", function () {
          ui.view = ui.formReturnView || "sentences";
          render();
        });
        document.getElementById("submitForm").addEventListener("click", function () {
          var content = document.getElementById("fContent").value.trim();
          if (!content) {
            document.getElementById("formError").textContent = "문장을 입력해 주세요.";
            return;
          }
          var fields = {
            content: content,
            author: document.getElementById("fAuthor").value.trim(),
            source: document.getElementById("fSource").value.trim()
          };
          if (e) {
            store.userSentences = store.userSentences.map(function (u) {
              return u.id === e.id ? extend({}, u, fields) : u;
            });
          } else {
            store.seq += 1;
            store.userSentences.push(extend({ id: "u:" + store.seq, isHidden: false, isFavorite: false }, fields));
          }
          invalidateSentencesCache();
          saveStore();
          ui.view = ui.formReturnView || "sentences";
          render();
        });
      }

      /* ── 키보드(물리 페이지 버튼) & 전역 이벤트 ── */
      document.addEventListener("keydown", function (e) {
        if (ui.view !== "frame" || !settings.seenOpening) return;
        if (["ArrowRight", "ArrowDown", "PageDown", " "].indexOf(e.key) !== -1) {
          e.preventDefault();
          pickNext(false);
        } else if (["ArrowLeft", "ArrowUp", "PageUp"].indexOf(e.key) !== -1) {
          e.preventDefault();
          goPrevious();
        }
      });
      setInterval(function () { fetchWeather(false); }, 5 * 60 * 1000);
      window.addEventListener("online", function () { fetchWeather(false); });
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) {
          if (ui.view === "frame") {
            updateTopLine();
            scheduleTopLineUpdate();
          }
          fetchWeather(false);
        }
      });

      fetchWeather(false);
      render();
