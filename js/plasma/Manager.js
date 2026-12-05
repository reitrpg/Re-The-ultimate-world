import BigNumber from "../number/BigNumber.js";
import eventBus from "../core/eventBus.js";

const MAX_AUTOMATION_UPGRADE_LEVEL = 12;

class PlasmaManager {
    constructor() {
        this.unlocked = false;
        this.energy = BigNumber.zero();
        this.automationUpgradeLevel = 0;
    }

    isUnlocked() {
        return this.unlocked === true;
    }

    getEnergy() {
        return this.energy;
    }

    getAutomationUpgradeLevel() {
        return this.automationUpgradeLevel;
    }

    getAutomationUpgradeCost() {
        if (this.automationUpgradeLevel >= MAX_AUTOMATION_UPGRADE_LEVEL) return null;
        let cost = BigNumber.one();
        for (let index = 0; index < this.automationUpgradeLevel; index++) {
            cost = cost.multiply(2 + 0.5 * index);
        }
        return cost;
    }

    getAutomationIntervalMs() {
        if (this.automationUpgradeLevel >= 2) return 100;
        if (this.automationUpgradeLevel === 1) return 500;
        return 1000;
    }

    getAutomationPurchaseCount() {
        if (this.automationUpgradeLevel >= MAX_AUTOMATION_UPGRADE_LEVEL) return Infinity;
        if (this.automationUpgradeLevel < 3) return 1;
        return 2 ** (this.automationUpgradeLevel - 2);
    }

    getAutomationUpgradeDescription() {
        const level = this.automationUpgradeLevel;
        if (level === 0) return "自動化の実行間隔を半分にする";
        if (level === 1) return "自動化の実行間隔を100msにする";
        if (level === 2) return "一度の自動購入数を2倍にする（2個）";
        if (level < 11) return "一度の自動購入数を" + this.getAutomationPurchaseCount() * 2 + "個にする";
        if (level === 11) return "購入可能な強化を全購入する";
        return "購入可能な強化を全購入する";
    }

    purchaseAutomationUpgrade() {
        if (!this.isUnlocked() || this.automationUpgradeLevel >= MAX_AUTOMATION_UPGRADE_LEVEL) return false;
        const cost = this.getAutomationUpgradeCost();
        if (!cost || !this.energy.greaterOrEqual(cost)) return false;
        this.energy = this.energy.subtract(cost);
        this.automationUpgradeLevel += 1;
        eventBus.emit("plasma:automation-speed:update");
        eventBus.emit("plasma:update");
        return true;
    }

    unlockFirst() {
        if (this.unlocked) return false;
        this.unlocked = true;
        this.energy = BigNumber.one();
        this.automationUpgradeLevel = 0;
        eventBus.emit("plasma:update");
        return true;
    }

    add(value) {
        if (!this.unlocked) return false;
        const gain = BigNumber.from(value);
        if (!gain.isFinite() || !gain.greater(0)) return false;
        this.energy = this.energy.add(gain);
        eventBus.emit("plasma:update");
        return true;
    }

    reset() {
        this.unlocked = false;
        this.energy = BigNumber.zero();
        this.automationUpgradeLevel = 0;
        eventBus.emit("plasma:update");
    }

    toJSON() {
        return {
            unlocked: this.unlocked,
            energy: this.energy.toJSON(),
            automationUpgradeLevel: this.automationUpgradeLevel
        };
    }

    load(data) {
        this.unlocked = data?.unlocked === true;
        this.energy = BigNumber.from(data?.energy ?? 0);
        if (!this.energy.isFinite() || this.energy.less(0)) this.energy = BigNumber.zero();
        if (this.unlocked && this.energy.isZero()) this.energy = BigNumber.one();
        const level = Number(data?.automationUpgradeLevel);
        this.automationUpgradeLevel = Number.isFinite(level)
            ? Math.max(0, Math.min(MAX_AUTOMATION_UPGRADE_LEVEL, Math.floor(level)))
            : 0;
        if (!this.unlocked) this.automationUpgradeLevel = 0;
    }
}

export default new PlasmaManager();
