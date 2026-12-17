// pages/index/index.js
const { isCloudEnabled } = require('../../utils/config');
const { toBaikeQuery } = require('../../utils/baikeQuery');
const { BIRD_SOUNDS } = require('../../utils/birdSounds');
const birdAudio = require('../../utils/birdAudio');
const { findNearestSpot } = require('../../utils/geo');
const { matchSeason } = require('../../utils/season');
const { SHENZHEN_BIRDING_SPOTS } = require('../../utils/birdingSpots');

// 内伶仃福田保护区沿岸近似示意区（非精确边界；spec 反目标：必须伴示意声明）
// 地图默认视角（深圳中心）——找附近跳转态 onHide 还原基准
const DEFAULT_MAP_CENTER = { longitude: 114.085947, latitude: 22.547000, scale: 12 };

const ECO_POLYGON_POINTS = [
  { latitude: 22.478, longitude: 113.970 },
  { latitude: 22.478, longitude: 114.000 },
  { latitude: 22.495, longitude: 114.012 },
  { latitude: 22.520, longitude: 114.008 },
  { latitude: 22.533, longitude: 114.003 },
  { latitude: 22.530, longitude: 113.978 },
  { latitude: 22.505, longitude: 113.968 }
];
const { matchesSpot, findSpotByName } = require('../../utils/birdingSpots');
// 观鸟点图层标记 id 区间上界(2000 + spot.id),随数据源长度自动跟随,勿写死
const SPOT_MARKER_ID_MAX = 2000 + SHENZHEN_BIRDING_SPOTS.length;
const { realBirdObservations } = require('../../utils/birdData');
const { SIBIAO_BIRDS } = require('../../utils/shenzhenBirds');
const { DEFAULT_BIRD_IMAGE, normalizeBirdImageUrl } = require('../../utils/image-utils');

Page({
  /**
   * 页面的初始数据
   */
  data: {
    longitude: 114.085947, // 深圳中心经度
    latitude: 22.547000,   // 深圳中心纬度
    scale: 12,
    markers: [],
    spotLayerOn: true,   // 观鸟点图层默认开启:开屏即标注全部观鸟点(无记录新点不标注会像缺失)
    spotMarkers: [],
    spotCard: null,
    seasonFilter: '全部',
    seasonPickerOpen: false,
    showObsForm: false,
    obsForm: { species: '', spotIndex: 0, date: '', remark: '' },
    obsSpotNames: [],
    obsQuickSpecies: [],
    myObsListOpen: false,
    myObservations: [],
    ecoLayerOn: false,
    ecoPolygons: [],
    mapMenuOpen: false,
    mapIncludePoints: [],
    showDetail: false,
    currentBird: {},
    birdData: [],
    featuredSpots: [],
    showActivityPanel: false,
    selectedSpot: null,
    showImagePreview: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 鸟鸣播放结束/失败时同步按钮状态
    birdAudio.setStateListener((playing) => this.setData({ isSoundPlaying: playing }));
    const selectedSpot = this.resolveSelectedSpot(options);
    if (selectedSpot) {
      wx.setStorageSync('selectedSpot', selectedSpot);
      this.applyMapCenterFromSpot(selectedSpot);
    }

    // 分享卡深链：白名单校验通过后走既有 pendingBirdSpecies 通道（装载完成后弹详情）
    const sharedSpecies = this.resolveSharedSpecies(options);
    if (sharedSpecies) {
      wx.setStorageSync('pendingBirdSpecies', sharedSpecies);
    }

    this.loadBirdData()
      .catch(error => {
        console.warn('数据加载失败，使用本地数据:', error);
        this.loadLocalBirdData();
      });
  },

  /**
   * 加载鸟类数据：本地优先，仅在显式开启云开发时才调用云函数
   */
  loadBirdData() {
    if (!isCloudEnabled()) {
      this.loadLocalBirdData();
      return Promise.resolve(false);
    }

    // 检查是否有选中的观鸟点，决定走哪个云函数
    const selectedSpot = wx.getStorageSync('selectedSpot');
    const fromCloud = selectedSpot
      ? this.loadBirdDataBySpot(selectedSpot.name)
      : this.loadBirdDataFromCloud();

    return fromCloud
      .then(success => {
        if (success) {
          this._loadedSpotName = (selectedSpot && selectedSpot.name) || '';
          return true;
        }
        console.warn('云端数据加载失败，使用本地数据');
        this.loadLocalBirdData();
        return false;
      })
      .catch(error => {
        console.warn('云端数据加载失败，使用本地数据:', error);
        this.loadLocalBirdData();
        return false;
      });
  },

  /**
   * 从云端加载指定观鸟点的鸟类数据
   */
  async loadBirdDataBySpot(spotName) {
    // 调用云函数获取特定观鸟点的鸟类观察数据
    const result = await wx.cloud.callFunction({
      name: 'getBirdDataBySpot',
      data: {
        spotName: spotName,
        limit: 100
      }
    });

    if (!result.result.success) {
      return false;
    }
    // 空数据（如集合未初始化）也是失败：回退本地，避免地图标记被静默清空
    if (!Array.isArray(result.result.data) || result.result.data.length === 0) {
      return false;
    }

    this.updateMapMarkers(result.result.data, {
      selectedSpot: result.result.selectedSpot,
      extra: { selectedSpot: result.result.selectedSpot }
    });

    const storedSpot = wx.getStorageSync('selectedSpot');
    this.applyMapCenterFromSpot(storedSpot || result.result.selectedSpot);

    return true;
  },

  /**
   * 从云端加载代表性观鸟点的鸟类数据
   */
  async loadBirdDataFromCloud() {
    // 调用云函数获取深圳代表性观鸟点的鸟类观察数据
    const result = await wx.cloud.callFunction({
      name: 'getFeaturedBirdingSpots',
      data: {
        includeNearby: false,
        limit: 100
      }
    });

    if (!result.result.success) {
      return false;
    }
    // 空数据（如集合未初始化）也是失败：回退本地，避免地图标记被静默清空
    if (!Array.isArray(result.result.data) || result.result.data.length === 0) {
      return false;
    }

    this.updateMapMarkers(result.result.data, {
      extra: { featuredSpots: result.result.spotsList }
    });

    return true;
  },

  /**
   * 加载本地鸟类数据
   */
  loadLocalBirdData() {
    let birdData = realBirdObservations;
    const selectedSpot = wx.getStorageSync('selectedSpot');

    if (selectedSpot && selectedSpot.name) {
      // URL 参数构造的 selectedSpot 只有 name/coordinates，先经统一数据源
      // 解析出带 aliases 的观鸟点，别名（如「福田红树林自然保护区」）才能命中
      const spotForFilter = findSpotByName(selectedSpot.name) || selectedSpot;
      const filtered = birdData.filter(bird => matchesSpot(bird.locationName, spotForFilter));
      if (filtered.length > 0) {
        birdData = filtered;
      } else {
        // 该观鸟点暂无详细记录：提示后兜底展示全量列表，地图仍保持该点为中心
        wx.showToast({
          title: '该观鸟点暂无详细记录，已展示周边/全部记录',
          icon: 'none'
        });
      }
    }

    // 无坐标时 applyMapCenterFromSpot 安全返回 false，不影响默认中心
    this.applyMapCenterFromSpot(selectedSpot);

    // 图片路径统一交由 normalizeBirdImageUrl 校验并回退默认图；
    // 无实拍图的记录保持空串（渲染层走占位块，不得回退成其他鸟种照片）
    birdData = birdData.map(bird => ({
      ...bird,
      imageUrl: bird.hasDistinctPhoto === false ? '' : normalizeBirdImageUrl(bird.imageUrl)
    }));

    this.updateMapMarkers(birdData, {
      extra: { selectedSpot: selectedSpot || null }
    });
    this._loadedSpotName = (selectedSpot && selectedSpot.name) || '';
  },

  /**
   * 点击标记事件。兼容真实事件（e.detail.markerId）与测试直调（e.markerId）。
   * id ≥ 2000 为观鸟点图层标记（2000 + spot.id），走观鸟点小卡分支。
   */
  onMarkerTap(e) {
    const markerId = (e.detail && e.detail.markerId !== undefined) ? e.detail.markerId : e.markerId;
    if (markerId > 2000 && markerId <= SPOT_MARKER_ID_MAX) {
      this.openSpotCard(markerId - 2000);
      return;
    }
    const selectedBird = this.data.birdData.find(bird => {
      const birdMarkerId = bird._id
        ? parseInt(bird._id.slice(-6), 16)
        : bird.id;
      return birdMarkerId === markerId;
    });

    if (selectedBird) {
      this.openBirdDetail(selectedBird);
    }
  },

  /** 打开鸟种详情：附加鸟鸣数据并复位播放状态 */
  openBirdDetail(bird) {
    this.setData({
      showDetail: true,
      currentBird: { ...bird, sound: BIRD_SOUNDS[bird.species] || null },
      isSoundPlaying: false
    });
  },

  /** 播放/停止当前详情鸟种的叫声 */
  toggleBirdSound() {
    const bird = this.data.currentBird;
    if (!bird || !bird.sound || !bird.sound.url) return;
    const playing = birdAudio.toggle(bird.species, bird.sound.url, bird.sound.startTime);
    this.setData({ isSoundPlaying: playing });
  },

  /**
   * 观鸟点图层：观鸟点专属标记（id = 2000 + spot.id，与鸟类标记空间隔离），上限 SPOT_MARKER_ID_MAX。
   * 残余碰撞风险：云端 _id 尾 6 位 hex 解析值理论可落该区间，概率可忽略。
   */
  buildSpotMarkers() {
    return SHENZHEN_BIRDING_SPOTS.map(spot => ({
      id: 2000 + spot.id,
      latitude: spot.coordinates.latitude,
      longitude: spot.coordinates.longitude,
      width: 40,
      height: 40,
      callout: {
        content: spot.name,
        display: 'BYCLICK',
        padding: 8,
        borderRadius: 4,
        bgColor: '#ffffff',
        color: '#175635',
        fontSize: 11,
        textAlign: 'center'
      },
      label: {
        content: spot.name.charAt(0),
        color: '#ffffff',
        fontSize: 12,
        bgColor: '#175635',
        borderColor: '#ffffff',
        borderWidth: 1,
        borderRadius: 5,
        padding: 5
      }
    }));
  },

  /**
   * 观鸟点图层开关：开启合并 spot 标记进 markers，关闭剥离并收起小卡。
   */
  onToggleSpotLayer() {
    const turningOn = !this.data.spotLayerOn;
    if (turningOn) {
      const spotMarkers = this.buildSpotMarkers();
      this.setData({
        spotLayerOn: true,
        spotMarkers,
        markers: this.data.markers.concat(spotMarkers)
      });
    } else {
      this.setData({
        spotLayerOn: false,
        markers: this.data.markers.filter(m => !(m.id > 2000 && m.id <= SPOT_MARKER_ID_MAX)),
        spotCard: null
      });
    }
  },

  /**
   * 季节筛选：只改档位，渲染统一走 updateMapMarkers（唯一筛选点，见下）。
   * 点位视图筛至空档：toast 提示并保持原档（防演示空地图事故）。
   */
  onSeasonFilter(e) {
    const filter = (e.currentTarget && e.currentTarget.dataset.filter) || e.filter || '全部';
    const base = this._seasonBase || this.data.birdData;
    const filtered = base.filter(b => matchSeason(b.season, filter));
    if (filtered.length === 0) {
      wx.showToast({ title: '该观鸟点暂无此季节记录', icon: 'none' });
      return;
    }
    this.setData({ seasonFilter: filter });
    this.updateMapMarkers(base);
  },

  /**
   * 打开观鸟点小卡（底部抽屉）
   */
  openSpotCard(spotId) {
    const spot = SHENZHEN_BIRDING_SPOTS.find(s => s.id === spotId);
    if (!spot) return;
    this.setData({
      spotCard: {
        name: spot.name,
        habitat: spot.habitat,
        specialSpecies: spot.special_species,
        coordinates: spot.coordinates,
        location: spot.location
      }
    });
  },

  closeSpotCard() {
    this.setData({ spotCard: null });
  },

  /**
   * 小卡导航入口（WXML 经 data 中转）
   */
  onSpotCardNav() {
    const card = this.data.spotCard;
    if (card) {
      this.onNavigateToSpot(card);
    }
  },

  /**
   * 小卡鸟名点击：复用特色鸟种消费链（本地命中→本地详情；未命中→百科合成），
   * 鸟详情弹层压在小卡之上，关闭后回到小卡（spotCard 全程不清除）
   */
  onSpotSpeciesTap(e) {
    const name = e.currentTarget.dataset.name;
    if (!name) return;
    wx.setStorageSync('pendingBirdSpecies', name);
    this.consumePendingBirdDetail(this.data.spotCard && this.data.spotCard.name);
  },

  /**
   * 公民科学：打开观察上传表单。观鸟点默认当前选中点（无则深圳湾），
   * 日期默认今天；快捷鸟种随所选点联动。
   */
  onOpenObsForm() {
    const stored = wx.getStorageSync('selectedSpot');
    let idx = SHENZHEN_BIRDING_SPOTS.findIndex(s => s.name === (stored && stored.name));
    if (idx < 0) idx = 0;
    const d = new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.setData({
      showObsForm: true,
      obsForm: { species: '', spotIndex: idx, date, remark: '' },
      obsSpotNames: SHENZHEN_BIRDING_SPOTS.map(s => s.name),
      obsQuickSpecies: SHENZHEN_BIRDING_SPOTS[idx].special_species,
      myObservations: wx.getStorageSync('myObservations') || []
    });
  },

  onCloseObsForm() {
    this.setData({ showObsForm: false });
  },

  onObsSpeciesInput(e) {
    this.setData({ 'obsForm.species': e.detail.value });
  },

  onObsRemarkInput(e) {
    this.setData({ 'obsForm.remark': e.detail.value });
  },

  /**
   * 选定观鸟点（六选一），快捷鸟种联动该点特色鸟种清单
   */
  onPickObsSpot(e) {
    const index = e.currentTarget.dataset.index;
    this.setData({
      'obsForm.spotIndex': index,
      obsQuickSpecies: SHENZHEN_BIRDING_SPOTS[index].special_species
    });
  },

  onQuickPickSpecies(e) {
    this.setData({ 'obsForm.species': e.currentTarget.dataset.name });
  },

  onToggleMyObs() {
    this.setData({
      myObsListOpen: !this.data.myObsListOpen,
      myObservations: wx.getStorageSync('myObservations') || []
    });
  },

  /**
   * 生态敏感区示意叠加：内伶仃福田保护区沿岸近似区（半透明绿）。
   */
  onToggleEcoLayer() {
    const turningOn = !this.data.ecoLayerOn;
    this.setData({
      ecoLayerOn: turningOn,
      ecoPolygons: turningOn
        ? [{
            points: ECO_POLYGON_POINTS,
            strokeWidth: 2,
            strokeColor: '#2e8b57aa',
            fillColor: '#2e8b5722'
          }]
        : []
    });
  },

  /**
   * 地图下拉菜单：找附近 / 观鸟点图层 / 活动中心三项收口，动作执行即收菜单。
   */
  onToggleMapMenu() {
    const opening = !this.data.mapMenuOpen;
    this.setData({ mapMenuOpen: opening, seasonPickerOpen: opening ? this.data.seasonPickerOpen : false });
  },

  onMenuFindNearby() {
    this.setData({ mapMenuOpen: false });
    return this.onFindNearby();
  },

  onMenuSpotLayer() {
    this.setData({ mapMenuOpen: false });
    if (!this.data.spotLayerOn) {
      this.onToggleSpotLayer();   // 菜单语义为「开启图层」,非切换(默认已开时保持开)
    }
  },

  onMenuActivity() {
    this.setData({ mapMenuOpen: false });
    this.showActivityPanel();
  },

  onMenuEcoLayer() {
    this.setData({ mapMenuOpen: false });
    this.onToggleEcoLayer();
  },

  /**
   * 季节下拉选项卡：展开/收起嵌套选项（春夏秋冬+全部），菜单保持展开。
   * 空档时 onSeasonFilter 会 toast 并保持当前档。
   */
  onMenuSeason() {
    this.setData({ seasonPickerOpen: !this.data.seasonPickerOpen });
  },

  /**
   * 选项卡点选：应用季节档并收起选项卡
   */
  onPickSeason(e) {
    const filter = e.currentTarget.dataset.filter;
    this.setData({ seasonPickerOpen: false });
    this.onSeasonFilter({ currentTarget: { dataset: { filter } } });
  },

  onMenuObsForm() {
    this.setData({ mapMenuOpen: false });
    this.onOpenObsForm();
  },

  /**
   * 提交观察记录：payload 的 locationName/coordinates 必须精确等于所选点
   * （核实后被 featured 查询命中上图，闭环关键）；云不可用不写本地。
   */
  onSubmitObservation() {
    const form = this.data.obsForm;
    const species = (form.species || '').trim();
    if (!species) {
      wx.showToast({ title: '请填写鸟种名', icon: 'none' });
      return Promise.resolve();
    }
    const spot = SHENZHEN_BIRDING_SPOTS[form.spotIndex];
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return new Promise((resolve) => {
      wx.cloud.callFunction({
        name: 'addRealBirdData',
        data: {
          observation: {
            species,
            commonName: species,
            location: { latitude: spot.coordinates.latitude, longitude: spot.coordinates.longitude },
            locationName: spot.name,
            date: form.date,
            time,
            description: form.remark || '用户观察记录',
            observer: '观鸟用户'
          }
        },
        success: (res) => {
          const result = res && res.result;
          if (result && result.success) {
            const list = wx.getStorageSync('myObservations') || [];
            list.push({ species, spotName: spot.name, date: form.date, status: '已提交 · 待核实' });
            wx.setStorageSync('myObservations', list);
            wx.showToast({ title: '已提交，待核实后上图', icon: 'none' });
            this.setData({
              showObsForm: false,
              obsForm: { ...this.data.obsForm, species: '', remark: '' },
              myObservations: list
            });
          } else {
            wx.showToast({ title: '需要网络才能提交，请稍后再试', icon: 'none' });
          }
          resolve();
        },
        fail: () => {
          wx.showToast({ title: '需要网络才能提交，请稍后再试', icon: 'none' });
          resolve();
        }
      });
    });
  },

  /**
   * 找附近观鸟点（跳转式）：定位 → 最近点 → 地图居中该点并自动开启观鸟点
   * 图层（不弹卡片，详情/导航走点标记小卡）。跳转态为临时态：onHide 还原默认。
   * 拒绝授权为一等路径：toast 降级并引导手动选点，不阻塞使用。
   */
  onFindNearby() {
    return new Promise((resolve) => {
      wx.getLocation({
        success: (res) => {
          const nearest = findNearestSpot(res.latitude, res.longitude, SHENZHEN_BIRDING_SPOTS);
          if (nearest) {
            const { latitude, longitude } = nearest.spot.coordinates;
            this._nearbyMode = true;
            this.setData({
              longitude,
              latitude,
              scale: 14,
              // include-points 绑定会覆盖 center，须同步框定到该点周边（±0.008° 同弹层惯例）
              mapIncludePoints: [
                { latitude: latitude - 0.008, longitude: longitude - 0.008 },
                { latitude: latitude + 0.008, longitude: longitude + 0.008 }
              ]
            });
            if (!this.data.spotLayerOn) {
              this.onToggleSpotLayer();
            } else {
              this.updateMapMarkers(this.data.birdData);   // 图层已开:重合成,确保 spot 标记在 markers 中
            }
          }
          resolve();
        },
        fail: () => {
          wx.showToast({ title: '未获得定位权限，请手动选择观鸟点', icon: 'none' });
          resolve();
        }
      });
    });
  },

  /**
   * 一键导航：拉起微信内置地图导航到指定观鸟点。
   * @param {object} spot birdingSpots 条目（coordinates/location/name）
   */
  onNavigateToSpot(spot) {
    wx.openLocation({
      latitude: spot.coordinates.latitude,
      longitude: spot.coordinates.longitude,
      name: spot.name,
      address: spot.location || ''
    });
  },

  /**
   * 关闭详情弹窗
   */
  closeDetail() {
    birdAudio.stop();
    this.setData({
      showDetail: false,
      isSoundPlaying: false,
      currentBird: {}
    });
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {
    const selectedSpot = wx.getStorageSync('selectedSpot');
    if (selectedSpot) {
      // 地图组件渲染后再定位一次，确保中心点生效
      setTimeout(() => {
        this.applyMapCenterFromSpot(selectedSpot);
      }, 100);
    }
  },

  /**
   * 从页面参数解析选中的观鸟点；参数无效时退回本地存储
   */
  resolveSelectedSpot(options = {}) {
    if (options.latitude && options.longitude) {
      const latitude = Number(options.latitude);
      const longitude = Number(options.longitude);
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        let name = options.spotName || '';
        if (name) {
          try {
            name = decodeURIComponent(name);
          } catch (error) {
            // 畸形百分号编码（如 '%E0%A4%A'）解码失败时保留原串
          }
        }
        return {
          name: name,
          coordinates: {
            latitude: latitude,
            longitude: longitude
          }
        };
      }
    }

    return wx.getStorageSync('selectedSpot') || null;
  },

  applyMapCenterFromSpot(spot) {
    const coords = spot && spot.coordinates;
    if (!coords) return false;

    const latitude = Number(coords.latitude);
    const longitude = Number(coords.longitude);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) return false;

    this.setData({
      longitude,
      latitude,
      scale: 14
    });
    return true;
  },

  buildBirdMarkers(birdData) {
    return birdData.map(bird => ({
      id: bird._id ? parseInt(bird._id.slice(-6), 16) : bird.id,
      latitude: bird.location.latitude,
      longitude: bird.location.longitude,
      width: 30,
      height: 30,
      callout: {
        content: `${bird.commonName || bird.species}\n${bird.locationName}`,
        display: 'BYCLICK',
        padding: 8,
        borderRadius: 4,
        bgColor: '#ffffff',
        color: '#000000',
        fontSize: 10,
        textAlign: 'center'
      },
      label: {
        content: (bird.commonName || bird.species || '?').charAt(0),
        color: '#ffffff',
        fontSize: 12,
        bgColor: '#2e8b57',
        borderColor: '#ffffff',
        borderWidth: 1,
        borderRadius: 5,
        padding: 5
      }
    }));
  },

  updateMapMarkers(birdData, options = {}) {
    // 唯一筛选点：任何装载路径（云/本地/onSeasonFilter）都先重置底表，
    // 再按当前季节档渲染——筛选激活时刷新不会让标记全量回显；
    // 刷新后筛至空档则保持全量渲染（防演示空地图，档位不变）
    this._seasonBase = birdData;
    let effective = birdData;
    if (this.data.seasonFilter !== '全部') {
      const filtered = birdData.filter(b => matchSeason(b.season, this.data.seasonFilter));
      if (filtered.length > 0) effective = filtered;
    }
    const markers = this.buildBirdMarkers(effective);
    const selectedSpot = wx.getStorageSync('selectedSpot');
    // 包围盒 + 安全边距：单条记录时矩形会退化为一个点，真机上 include-points
    // 对退化矩形表现不稳定（异常缩放/忽略标记），加 ±0.008°（约 1km）边距保证标记居中可见
    const PAD = 0.008;
    const points = markers.map(marker => ({
      latitude: marker.latitude,
      longitude: marker.longitude
    }));
    if (selectedSpot && selectedSpot.coordinates) {
      points.push({
        latitude: Number(selectedSpot.coordinates.latitude),
        longitude: Number(selectedSpot.coordinates.longitude)
      });
    }
    const lats = points.map(p => p.latitude);
    const lngs = points.map(p => p.longitude);
    const mapIncludePoints = [
      { latitude: Math.min(...lats) - PAD, longitude: Math.min(...lngs) - PAD },
      { latitude: Math.max(...lats) + PAD, longitude: Math.max(...lngs) + PAD }
    ];

    // 观鸟点图层开启时，任何重建路径（云/本地装载、季节筛选）都重新合并 spot 标记，
    // 避免图层状态与标记实际内容脱节
    const composedMarkers = this.data.spotLayerOn
      ? markers.concat(this.buildSpotMarkers())
      : markers;

    this.setData({
      markers: composedMarkers,
      birdData: effective,
      mapIncludePoints,
      ...(options.extra || {})
    });

    // 唯一消费挂点：本地/云上所有 birdData 装载路径都经过这里，
    // 保证弹出详情时数据已就绪（云端异步路径 onLoad 末尾尚未加载完）
    this.consumePendingBirdDetail();
  },

  /**
   * 一次性消费 birding-spots 页特色鸟种 chip 写入的 pendingBirdSpecies：
   * 按鸟种名在 birdData 中严格相等匹配（云端记录只有 _id 无数字 id，
   * id 契约在 cloudEnabled 下永不命中；同一观鸟点的 birdData 内鸟种名
   * 唯一，按名匹配无歧义），命中即按 onMarkerTap 同路径弹出详情。
   * 无论命中与否都先清除 key（一次性消费，后续 onShow 重新加载也不会
   * 再次弹出）；未命中时云开启则调 getBirdEncyclopedia 动态生成弹层
   * （success/fail 回调只使用闭包里的 pendingSpecies，绝不重读 storage），
   * 云关闭或云函数失败/无词条则降级为复制百科链接。
   */
  consumePendingBirdDetail(contextSpotName) {
    const pendingSpecies = wx.getStorageSync('pendingBirdSpecies');
    if (pendingSpecies === '' || pendingSpecies === null || pendingSpecies === undefined) return;

    wx.removeStorageSync('pendingBirdSpecies');
    const selectedBird = this.data.birdData.find(bird => bird.species === pendingSpecies);
    if (selectedBird) {
      this.openBirdDetail(selectedBird);
      // 无实拍图：按百科模式补图片（本地观察元数据保留）
      if (selectedBird.hasDistinctPhoto === false || !selectedBird.imageUrl) {
        this.enrichImageFromBaike(selectedBird.species);
      }
      return;
    }

    if (isCloudEnabled() && wx.cloud && wx.cloud.callFunction) {
      wx.cloud.callFunction({
        name: 'getBirdEncyclopedia',
        data: { name: toBaikeQuery(pendingSpecies) },
        success: (res) => {
          const result = res && res.result;
          if (result && result.found) {
            // 百科鸟按本地鸟同款元信息版式呈现：上下文观鸟点优先取显式参数
            // （小卡来源），否则回退 storage selectedSpot；时间/观察者无数据，留空不造假
            const storedSpot = wx.getStorageSync('selectedSpot');
            const contextName = contextSpotName || (storedSpot && storedSpot.name);
            const contextSpot = contextName ? findSpotByName(contextName) : null;
            this.setData({
              showDetail: true,
              isSoundPlaying: false,
              currentBird: {
                species: pendingSpecies,
                sound: BIRD_SOUNDS[pendingSpecies] || null,
                commonName: result.title || pendingSpecies,
                scientificName: result.scientificName || '',
                description: result.abstract || '',
                imageUrl: result.imageUrl || '',
                fromBaike: true,
                sourceUrl: result.sourceUrl,
                locationName: contextName ? `${contextName}（特色鸟种）` : '',
                habitat: contextSpot ? contextSpot.habitat : '',
                season: '',
                date: '',
                time: '',
                observer: ''
              }
            });
          } else {
            this.fallbackClipboard(pendingSpecies);
          }
        },
        fail: () => this.fallbackClipboard(pendingSpecies)
      });
      return;
    }

    this.fallbackClipboard(pendingSpecies);
  },

  /**
   * 无实拍图的本地记录：调百科补图片（含来源标注）。
   * 仅当详情仍停留在该鸟种时填充，防止用户已切换后串图。
   */
  enrichImageFromBaike(name) {
    if (!(isCloudEnabled() && wx.cloud && wx.cloud.callFunction)) return;
    wx.cloud.callFunction({
      name: 'getBirdEncyclopedia',
      data: { name },
      success: (res) => {
        const result = res && res.result;
        const bird = this.data.currentBird;
        if (result && result.found && result.imageUrl && bird && bird.species === name) {
          this.setData({
            'currentBird.imageUrl': result.imageUrl,
            'currentBird.imageFromBaike': true
          });
        }
      },
      fail: () => {}
    });
  },

  /**
   * 百科降级兜底：复制词条链接到剪贴板（微信 web-view 无法配置第三方
   * 业务域名，剪贴板是标准做法）
   */
  fallbackClipboard(name) {
    wx.setClipboardData({
      data: `https://baike.baidu.com/item/${encodeURIComponent(toBaikeQuery(name))}`,
      success: () => wx.showToast({
        title: '已复制百科链接，请在浏览器打开',
        icon: 'none'
      })
    });
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    const selectedSpot = wx.getStorageSync('selectedSpot');
    const spotName = (selectedSpot && selectedSpot.name) || '';

    // onLoad 已加载且观鸟点未变化时跳过，避免 onLoad+onShow 双份加载
    if (this._loadedSpotName !== undefined && spotName !== this._loadedSpotName) {
      this.applyMapCenterFromSpot(selectedSpot);

      // 重新加载数据以反映所选观鸟点
      this.loadBirdData()
        .catch(error => {
          console.warn('数据加载失败，使用本地数据:', error);
          this.loadLocalBirdData();
        });
    }
  },

  /**
   * 生命周期函数--监听页面隐藏。
   * 找附近跳转态在此还原默认设置（用户返回后地图回到深圳中心默认视图）。
   */
  onHide() {
    if (this._nearbyMode) {
      this._nearbyMode = false;
      if (!this.data.spotLayerOn) {
        this.onToggleSpotLayer();   // 还原默认视图:图层默认开
      }
      this.setData({
        longitude: DEFAULT_MAP_CENTER.longitude,
        latitude: DEFAULT_MAP_CENTER.latitude,
        scale: DEFAULT_MAP_CENTER.scale,
        mapIncludePoints: [],
        spotCard: null
      });
    }
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 页面卸载时执行
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    // 下拉刷新时执行
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {
    // 上拉触底时执行
  },

  /**
   * 分享卡深链参数解析：species 白名单校验（严格命中鸟种名单、长度 ≤ 12），
   * 畸形编码/非法值一律拒绝——参数只用于种名匹配，不进任何拼接路径
   */
  resolveSharedSpecies(options = {}) {
    if (!options.species) return '';
    let decoded;
    try {
      decoded = decodeURIComponent(options.species);
    } catch (error) {
      return '';
    }
    if (decoded.length > 12) return '';
    return SIBIAO_BIRDS.some(bird => bird.name === decoded) ? decoded : '';
  },

  /**
   * 动态分享卡：详情弹层开着时分享「发现鸟」+ 鸟图 + species 深链；
   * 否则保持默认文案
   */
  onShareAppMessage() {
    const bird = this.data.currentBird;
    if (this.data.showDetail && bird && bird.species) {
      return {
        title: `我在${bird.locationName || '深圳'}发现了${bird.commonName || bird.species}`,
        path: `/pages/index/index?species=${encodeURIComponent(bird.species)}`,
        imageUrl: bird.imageUrl || undefined
      };
    }
    return {
      title: '深圳鸟类分布图',
      path: '/pages/index/index'
    };
  },

  /** 朋友圈分享：query 与好友分享卡同参（深链到同一详情） */
  onShareTimeline() {
    const bird = this.data.currentBird;
    return {
      title: '深圳鸟类分布图',
      query: (this.data.showDetail && bird && bird.species)
        ? `species=${encodeURIComponent(bird.species)}`
        : ''
    };
  },

  /**
   * 显示活动面板
   */
  showActivityPanel() {
    this.setData({
      showActivityPanel: true
    });
  },

  /**
   * 隐藏活动面板
   */
  hideActivityPanel() {
    this.setData({
      showActivityPanel: false
    });
  },

  /**
   * 处理活动选择事件
   */
  onActivitySelected(e) {
    const { activityId } = e.detail;

    // 根据活动ID导航到对应的页面
    switch(activityId) {
      case 'identification-game':
        wx.navigateTo({
          url: '/pages/activities/identification-game'
        });
        break;
      case 'knowledge-quiz':
        wx.navigateTo({
          url: '/pages/activities/knowledge-quiz'
        });
        break;
      case 'check-in':
        wx.navigateTo({
          url: '/pages/activities/check-in'
        });
        break;
      default:
        console.error('Unknown activity ID:', activityId);
        break;
    }

    // 关闭活动面板
    this.setData({
      showActivityPanel: false
    });
  },

  /**
   * 预览鸟类图片：外链走 wx.previewImage，本地包内路径用内置全屏弹层
   * （真机上 wx.previewImage 对包内路径不可靠）
   */
  previewBirdImage() {
    const currentBird = this.data.currentBird;
    if (!currentBird || !currentBird.imageUrl) return;

    if (/^https?:\/\//i.test(currentBird.imageUrl)) {
      wx.previewImage({
        urls: [currentBird.imageUrl],
        current: currentBird.imageUrl
      });
      return;
    }

    this.setData({ showImagePreview: true });
  },

  /**
   * 关闭本地图片全屏预览弹层
   */
  closeImagePreview() {
    this.setData({ showImagePreview: false });
  },

  /**
   * 图片加载错误处理：回退默认图（仅回退一次，避免死循环）
   */
  onImageError() {
    // 图片加载失败：清空图片走占位块（不拿任何鸟种照片冒充，避免张冠李戴）
    const currentBird = this.data.currentBird;
    if (currentBird && currentBird.imageUrl) {
      this.setData({
        'currentBird.imageUrl': '',
        'currentBird.hasDistinctPhoto': false
      });
    }
  },

  /**
   * 复制百度百科原文链接：仅云端词条合成弹层（fromBaike）有 sourceUrl，
   * 普通记录弹层不会渲染来源行，此处兜底防御缺字段/无弹层的调用
   */
  copyBaikeSource() {
    if (!this.data.currentBird || !this.data.currentBird.sourceUrl) return;
    wx.setClipboardData({
      data: this.data.currentBird.sourceUrl,
      success: () => wx.showToast({ title: '已复制原文链接', icon: 'none' })
    });
  },

  /**
   * 跳转到头像商店
   */
  goToAvatarShop() {
    wx.navigateTo({
      url: '/pages/avatar-shop/avatar-shop'
    });
  }
});
