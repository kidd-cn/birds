// 深圳鸟类大全：100+ 条已背书名录，居留型 × 区域双维筛选。
const { SIBIAO_BIRDS } = require('../../utils/shenzhenBirds');
const { SHENZHEN_BIRDING_SPOTS } = require('../../utils/birdingSpots');
const { buildSpeciesRegions, regionsOf, filterBirds, CITYWIDE } = require('../../utils/birdEncyclopedia');

const RESIDENCY_TABS = ['全部', '留鸟', '冬候鸟', '夏候鸟', '旅鸟'];

Page({
  data: {
    residencyTabs: RESIDENCY_TABS,
    residencyFilter: '全部',
    regionChips: ['全部'],
    regionFilter: '全部',
    birds: [],
    filtered: [],
    count: 0
  },

  onLoad() {
    const regionMap = buildSpeciesRegions();
    const birds = SIBIAO_BIRDS.map((bird) => {
      const regions = regionsOf(bird.name, regionMap);
      return { ...bird, regions, regionText: regions.join(' · ') };
    });
    const regionChips = ['全部'].concat(SHENZHEN_BIRDING_SPOTS.map((spot) => spot.name), [CITYWIDE]);
    this.setData({ birds, filtered: birds, count: birds.length, regionChips });
  },

  onResidencyTab(e) {
    const index = e.currentTarget.dataset.index;
    this.setData({ residencyFilter: this.data.residencyTabs[index] });
    this.applyFilter();
  },

  onRegionChip(e) {
    this.setData({ regionFilter: e.currentTarget.dataset.region });
    this.applyFilter();
  },

  applyFilter() {
    const filtered = filterBirds(this.data.birds, {
      residency: this.data.residencyFilter,
      region: this.data.regionFilter
    });
    this.setData({ filtered, count: filtered.length });
  }
});
