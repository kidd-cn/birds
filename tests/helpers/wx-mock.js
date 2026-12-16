/**
 * wx / Page / Component / App 测试桩。
 *
 * REPO_ROOT = path.resolve(__dirname, '../..')；参数 p 是相对仓库根目录的路径。
 * 所有 capture 与 create 开头的导出行为以 tests/helpers/wx-mock.test.js 的断言为准。
 */

const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '../..');

function deepClone(value) {
  return structuredClone(value);
}

/**
 * 把 setData 的补丁合并进 target，支持平铺键、'a.b' 嵌套路径与 'arr[0].k' 数组下标。
 */
function parsePath(key) {
  const segments = [];
  const pattern = /[^.[\]]+|\[(\d+)\]/g;
  let match;
  while ((match = pattern.exec(key)) !== null) {
    segments.push(match[1] !== undefined ? Number.parseInt(match[1], 10) : match[0]);
  }
  return segments;
}

function applyPatch(target, patch) {
  Object.keys(patch).forEach((key) => {
    const value = patch[key];
    const segments = parsePath(key);
    let node = target;
    for (let i = 0; i < segments.length - 1; i += 1) {
      const segment = segments[i];
      const nextIsIndex = typeof segments[i + 1] === 'number';
      if (node[segment] === null || node[segment] === undefined) {
        node[segment] = nextIsIndex ? [] : {};
      }
      node = node[segment];
    }
    node[segments[segments.length - 1]] = value;
  });
}

/**
 * 全新的 wx 桩。Storage 三个方法带实现（数据存放在 wx.__storage 这个 Map 里，
 * 测试夹具可直接读写）；getWindowInfo 返回 375x667@2x，showModal 自动回调
 * success({ confirm: true })，createSelectorQuery 返回链式桩并以 [null] 回调；
 * 其余均为 jest.fn()。overrides 浅合并到默认桩之上，可覆盖同名 API。
 */
function createWxMock(overrides = {}) {
  const storage = new Map();
  const query = {
    select: () => query,
    fields: () => query,
    exec: (cb) => { if (cb) cb([null]); }
  };
  const mock = {
    __storage: storage,
    getStorageSync: jest.fn((key) => (storage.has(key) ? storage.get(key) : '')),
    setStorageSync: jest.fn((key, value) => { storage.set(key, deepClone(value)); }),
    removeStorageSync: jest.fn((key) => { storage.delete(key); }),
    showToast: jest.fn(),
    setClipboardData: jest.fn((options) => { if (options && options.success) options.success(); }),
    showModal: jest.fn((options) => { if (options && options.success) options.success({ confirm: true }); }),
    showLoading: jest.fn(),
    hideLoading: jest.fn(),
    navigateTo: jest.fn(),
    reLaunch: jest.fn(),
    switchTab: jest.fn(),
    getCurrentPages: jest.fn(() => [{}, {}]),
    redirectTo: jest.fn(),
    navigateBack: jest.fn(),
    setNavigationBarTitle: jest.fn(),
    previewImage: jest.fn(),
    openSetting: jest.fn(),
    getWindowInfo: jest.fn(() => ({ windowWidth: 375, windowHeight: 667, pixelRatio: 2 })),
    createSelectorQuery: jest.fn(() => query),
    canvasToTempFilePath: jest.fn(),
    saveImageToPhotosAlbum: jest.fn(),
    // 定位：默认授权成功返回固定坐标；置 wx.__locationDenied = true 走拒绝路径。
    // openLocation 为纯 spy，供「一键导航」断言入参
    getLocation: jest.fn((options) => {
      if (mock.__locationDenied) {
        if (options && options.fail) options.fail({ errMsg: 'getLocation:fail auth deny' });
        return;
      }
      if (options && options.success) options.success({ latitude: 22.54, longitude: 113.93 });
    }),
    openLocation: jest.fn(),
    // InnerAudioContext 桩：记录 src/play/stop 调用，onEnded 回调可手动触发
    createInnerAudioContext: jest.fn(() => {
      const audio = {
        src: '',
        startTime: 0,
        paused: true,
        play: jest.fn(() => { audio.paused = false; }),
        pause: jest.fn(() => { audio.paused = true; }),
        stop: jest.fn(() => { audio.paused = true; }),
        destroy: jest.fn(),
        _ended: null,
        onEnded: jest.fn((cb) => { audio._ended = cb; }),
        _error: null,
        onError: jest.fn((cb) => { audio._error = cb; }),
        _fireEnded: () => { if (audio._ended) audio._ended(); },
        _fireError: () => { if (audio._error) audio._error({ errMsg: 'play:fail' }); }
      };
      return audio;
    }),
    cloud: { init: jest.fn(), callFunction: jest.fn() }
  };
  mock.__locationDenied = false;
  return Object.assign(mock, overrides);
}

/** jest.resetModules() + global.wx = createWxMock(overrides)，返回该 wx。 */
function installWxMock(overrides = {}) {
  jest.resetModules();
  const wx = createWxMock(overrides);
  global.wx = wx;
  return wx;
}

/** 按仓库根路径 require 一个模块（配合 installWxMock 的 resetModules 可拿到全新实例）。 */
function loadModule(p) {
  return require(path.resolve(REPO_ROOT, p));
}

/** 用捕获版全局构造器加载模块，返回传给该构造器的配置。 */
function captureWith(apiName, p) {
  jest.resetModules();
  const hadWx = Object.prototype.hasOwnProperty.call(global, 'wx');
  if (!hadWx) global.wx = createWxMock();
  const hadGetApp = Object.prototype.hasOwnProperty.call(global, 'getApp');
  if (!hadGetApp) global.getApp = () => ({ globalData: {} });
  const hadApi = Object.prototype.hasOwnProperty.call(global, apiName);
  const previousApi = global[apiName];
  let captured;
  global[apiName] = (config) => { captured = config; };
  try {
    require(path.resolve(REPO_ROOT, p));
  } finally {
    if (hadApi) global[apiName] = previousApi; else delete global[apiName];
    if (!hadGetApp) delete global.getApp;
    if (!hadWx) delete global.wx;
  }
  if (!captured) {
    throw new Error(`capture${apiName}: 加载 ${p} 时没有调用 ${apiName}()`);
  }
  return captured;
}

/** 用捕获版 global.Page 加载页面模块，返回传给 Page() 的配置。 */
function capturePage(p) {
  return captureWith('Page', p);
}

/** 同 capturePage，针对 Component()。 */
function captureComponent(p) {
  return captureWith('Component', p);
}

/** 同 capturePage，针对 App()。 */
function captureApp(p) {
  return captureWith('App', p);
}

function makeSetData(instance) {
  return jest.fn((patch, callback) => {
    applyPatch(instance.data, patch);
    if (typeof callback === 'function') callback();
  });
}

/**
 * 页面实例：data 深拷贝；绑定 config 上所有函数成员；setData 把补丁合并进 data
 * 再执行回调；最后合并 overrides。
 */
function createPageInstance(config, overrides = {}) {
  const instance = { data: deepClone(config.data || {}) };
  Object.keys(config).forEach((key) => {
    if (typeof config[key] === 'function') {
      instance[key] = config[key].bind(instance);
    }
  });
  instance.setData = makeSetData(instance);
  Object.assign(instance, overrides);
  return instance;
}

/**
 * 组件实例：data = 属性默认值 + data；properties = 属性默认值；triggerEvent 为
 * jest.fn()；绑定 methods 与 lifetimes（兼容顶层遗留生命周期写法）。
 */
function createComponentInstance(config) {
  const defaults = {};
  Object.keys(config.properties || {}).forEach((name) => {
    const definition = config.properties[name];
    defaults[name] = definition && typeof definition === 'object' && 'value' in definition
      ? deepClone(definition.value)
      : undefined;
  });
  const instance = {};
  instance.data = Object.assign(deepClone(defaults), deepClone(config.data || {}));
  instance.properties = Object.assign({}, defaults);
  instance.triggerEvent = jest.fn();
  instance.setData = makeSetData(instance);
  ['methods', 'lifetimes'].forEach((group) => {
    Object.keys(config[group] || {}).forEach((key) => {
      if (typeof config[group][key] === 'function') {
        instance[key] = config[group][key].bind(instance);
      }
    });
  });
  Object.keys(config).forEach((key) => {
    if (typeof config[key] === 'function' && !(key in instance)) {
      instance[key] = config[key].bind(instance);
    }
  });
  return instance;
}

/** App 实例：globalData 深拷贝 + 绑定函数成员。 */
function createAppInstance(config) {
  const instance = { globalData: deepClone(config.globalData || {}) };
  Object.keys(config).forEach((key) => {
    if (typeof config[key] === 'function') {
      instance[key] = config[key].bind(instance);
    }
  });
  return instance;
}

module.exports = {
  createWxMock,
  installWxMock,
  loadModule,
  capturePage,
  captureComponent,
  captureApp,
  createPageInstance,
  createComponentInstance,
  createAppInstance,
  applyPatch
};
