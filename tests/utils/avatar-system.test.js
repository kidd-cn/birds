const { installWxMock, loadModule } = require('../helpers/wx-mock');
const fs = require('fs'), path = require('path');
const REPO_ROOT = path.resolve(__dirname, '../..');

describe('avatar-system', () => {
  let wx;
  let ps;
  let av;

  beforeEach(() => {
    wx = installWxMock();
    ps = loadModule('miniprogram/utils/points-system');
    av = loadModule('miniprogram/utils/avatar-system');
  });

  test('首次 init 后拥有并装备默认头像 sparrow', () => {
    av.init();
    const all = av.getAllAvatars();
    const sparrow = all.find(a => a.id === 'sparrow');
    expect(sparrow).toBeTruthy();
    expect(sparrow.owned).toBe(true);
    expect(sparrow.equipped).toBe(true);
    expect(av.getEquippedAvatar().id).toBe('sparrow');
  });

  test('普通档位始终解锁，总获得积分不足 100 时稀有档位未解锁', () => {
    ps.addPoints('setup', 50);
    av.reset();
    av.init();
    const all = av.getAllAvatars();
    const normalAvatars = all.filter(a => a.tier === 'normal');
    expect(normalAvatars.every(a => a.unlocked === true)).toBe(true);
    const rare = all.filter(a => a.tier === 'rare');
    expect(rare[0].unlocked).toBe(false);
  });

  test('总获得积分达到 100 时稀有档位解锁', () => {
    ps.addPoints('setup', 50);
    av.reset();
    av.init();
    ps.addPoints('more', 50);
    expect(av.getAllAvatars().find(a => a.id === 'hoopoe').unlocked).toBe(true);
  });

  test('积分足够时购买 pigeon 成功', () => {
    ps.addPoints('setup', 50);
    av.reset();
    av.init();
    ps.addPoints('more', 50);
    ps.addPoints('more2', 200);
    const r1 = av.purchaseAvatar('pigeon');
    expect(r1.success).toBe(true);
    expect(av.getAllAvatars().find(a => a.id === 'pigeon').owned).toBe(true);
  });

  test('档位未解锁时购买返回 tier_locked', () => {
    ps.addPoints('low', 10);
    av.reset();
    av.init();
    const r2 = av.purchaseAvatar('hoopoe');
    expect(r2.success).toBe(false);
    expect(r2.reason).toBe('tier_locked');
  });

  test('已拥有时购买返回 already_owned', () => {
    ps.addPoints('enough', 500);
    av.reset();
    av.init();
    av.purchaseAvatar('pigeon');
    const r3 = av.purchaseAvatar('pigeon');
    expect(r3.success).toBe(false);
    expect(r3.reason).toBe('already_owned');
  });

  test('装备已拥有的头像成功，装备未拥有的返回 not_owned', () => {
    ps.addPoints('enough', 500);
    av.reset();
    av.init();
    av.purchaseAvatar('pigeon');
    const r4 = av.equipAvatar('pigeon');
    expect(r4.success).toBe(true);
    expect(av.getEquippedAvatar().id).toBe('pigeon');
    av.reset();
    av.init();
    const r5 = av.equipAvatar('hoopoe');
    expect(r5.success).toBe(false);
    expect(r5.reason).toBe('not_owned');
  });

  test('总获得积分异常为 NaN 时 getAllAvatars 不崩溃', () => {
    const originalGetTotalEarned = ps.getTotalEarned;
    ps.getTotalEarned = () => NaN;
    av.reset();
    av.init();
    expect(() => av.getAllAvatars()).not.toThrow();
    expect(av.getAllAvatars().length).toBe(av.AVATARS.length);
    ps.getTotalEarned = originalGetTotalEarned;
  });

  test('init 修复「已装备头像不在已拥有列表」的损坏状态', () => {
    wx.__storage.set('avatar-system', { ownedAvatars: ['sparrow'], equippedAvatar: 'ghost' });
    av.init();
    expect(av.getEquippedAvatar().id).toBe('sparrow');
  });

  test('ownedAvatars 不是数组时回退为只拥有默认头像', () => {
    wx.__storage.set('avatar-system', { ownedAvatars: 'not-an-array', equippedAvatar: 'sparrow' });
    av.init();
    const corruptAll = av.getAllAvatars();
    expect(corruptAll.find(a => a.id === 'sparrow').owned).toBe(true);
    expect(corruptAll.filter(a => a.owned).length).toBe(1);
  });

  it('13 个头像均指向 images/avatars/<id>.png 且文件存在', () => {
    av.AVATARS.forEach(a => {
      expect(a.image).toBe(`/images/avatars/${a.id}.png`);
      expect(fs.existsSync(path.join(REPO_ROOT, 'miniprogram', a.image))).toBe(true);
    });
  });

  it('getEquippedAvatar 返回 tierColor', () => {
    av.reset(); av.init();
    expect(av.getEquippedAvatar().tierColor).toBe('#4CAF50');   // sparrow 是 normal
  });
});
