const fs = require('fs'), path = require('path');
const { installWxMock, captureComponent, createComponentInstance } = require('../../helpers/wx-mock');
let component;
beforeEach(() => { installWxMock(); component = createComponentInstance(captureComponent('miniprogram/components/activity-panel/activity-panel')); });

it('默认不可见，列出三个活动', () => {
  expect(component.data.visible).toBe(false);
  expect(component.data.activities.map(a => a.id)).toEqual(['identification-game', 'knowledge-quiz', 'check-in']);
});

it('关闭与选择活动时派发对应事件', () => {
  component.handleClose();
  expect(component.triggerEvent).toHaveBeenCalledWith('close', { visible: false });
  component.triggerEvent.mockClear();
  component.handleActivitySelect({ currentTarget: { dataset: { activityId: 'knowledge-quiz' } } });
  expect(component.triggerEvent).toHaveBeenCalledWith('activitySelected', {
    activity: expect.objectContaining({ id: 'knowledge-quiz' }), activityId: 'knowledge-quiz'
  });
});

it('点遮罩关闭，点面板内容不关闭', () => {
  component.handleOverlayClick({ target: { id: 'overlay' } });
  expect(component.triggerEvent).toHaveBeenCalledWith('close', { visible: false });
  component.triggerEvent.mockClear();
  component.handleOverlayClick({ target: { id: 'panel-content' } });
  expect(component.triggerEvent).not.toHaveBeenCalled();
});

it('WXML 与 JS 的 dataset / id 约定一致', () => {
  const wxml = fs.readFileSync(path.resolve(__dirname, '../../../miniprogram/components/activity-panel/activity-panel.wxml'), 'utf8');
  expect(wxml).toContain('data-activity-id="{{item.id}}"');
  expect(wxml).toContain('id="overlay"');
});
