#!/bin/bash
# 微信小程序初始化脚本

echo "深圳市鸟类分布地图小程序 - 项目初始化"
echo "====================================="

echo "项目结构检查..."
if [ -d "miniprogram" ]; then
    echo "✓ miniprogram 目录存在"
else
    echo "✗ miniprogram 目录不存在"
    exit 1
fi

if [ -f "miniprogram/app.json" ]; then
    echo "✓ app.json 存在"
else
    echo "✗ app.json 不存在"
    exit 1
fi

if [ -f "miniprogram/app.js" ]; then
    echo "✓ app.js 存在"
else
    echo "✗ app.js 不存在"
    exit 1
fi

if [ -f "project.config.json" ]; then
    echo "✓ project.config.json 存在"
else
    echo "✗ project.config.json 不存在"
    exit 1
fi

echo ""
echo "project.config.json 已在仓库根目录配置 miniprogramRoot，请在微信开发者工具中从仓库根目录导入项目"

echo ""
echo "检查页面文件..."

if [ -d "miniprogram/pages/index" ]; then
    echo "✓ index 页面目录存在"

    files=("index.js" "index.json" "index.wxml" "index.wxss")
    for file in "${files[@]}"; do
        if [ -f "miniprogram/pages/index/$file" ]; then
            echo "  ✓ $file 存在"
        else
            echo "  ✗ $file 不存在"
        fi
    done
else
    echo "✗ index 页面目录不存在"
fi

echo ""
echo "检查云函数..."

cloud_functions=("getBirdData" "addBirdData" "getRealBirdData" "addRealBirdData" "getBirdDataByLocation" "getBirdDataBySpot" "getFeaturedBirdingSpots" "initBirdDatabase")
for func in "${cloud_functions[@]}"; do
    if [ -d "cloudfunctions/$func" ]; then
        echo "✓ $func 云函数目录存在"

        files=("index.js" "config.json" "package.json")
        for file in "${files[@]}"; do
            if [ -f "cloudfunctions/$func/$file" ]; then
                echo "  ✓ $file 存在"
            else
                echo "  ✗ $file 不存在"
            fi
        done
    else
        echo "✗ $func 云函数目录不存在"
    fi
done

echo ""
echo "项目初始化完成!"
echo ""
echo "要运行此微信小程序，请："
echo "1. 打开微信开发者工具"
echo "2. 点击 '添加项目'"
echo "3. 从仓库根目录导入项目（project.config.json 已配置 miniprogramRoot）"
echo "4. AppID 已在 project.config.json 中配置"
echo "5. 默认本地模式无需云环境；如需云端数据，请开通云开发并部署 cloudfunctions/ 下的云函数（见 CLOUD_DEPLOY_GUIDE.md）"
echo ""
echo "项目功能:"
echo "- 交互式地图展示深圳市鸟类分布"
echo "- 覆盖深圳 6 个真实观鸟点"
echo "- 点击地图标记查看鸟类详细信息与大图预览"
echo "- 积分、头像、观鸟学堂等游戏化能力"
echo "- 云端数据存储和管理（云开关默认关闭，本地模式可用）"
