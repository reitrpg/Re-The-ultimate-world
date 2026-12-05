import eventBus from "../core/eventBus.js";
import PlasmaManager from "../plasma/Manager.js";
import Formatter from "../utils/Formatter.js";
import TabUI from "./TabUI.js";

class PlasmaUI {
    constructor() {
        this.initialized = false;
    }

    initialize() {
        if (this.initialized) return;
        this.initialized = true;
        eventBus.on("plasma:update", () => this.render());
        eventBus.on("phase:transition:complete", () => {
            this.render();
            TabUI.open("plasma");
        });
        eventBus.on("input:pressed", payload => {
            if (payload?.target?.dataset?.action !== "plasma:buy-automation-speed") return;
            PlasmaManager.purchaseAutomationUpgrade();
        });
        this.render();
    }

    renderAutomationUpgrade() {
        const container = document.getElementById("plasma-automation-upgrade");
        if (!container) return;
        const level = PlasmaManager.getAutomationUpgradeLevel();
        const cost = PlasmaManager.getAutomationUpgradeCost();
        const maxed = cost === null;
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.action = "plasma:buy-automation-speed";
        button.textContent = maxed ? "最大強化" : "購入";
        button.disabled = maxed || !PlasmaManager.getEnergy().greaterOrEqual(cost);

        const costText = document.createElement("p");
        costText.textContent = maxed ? "コスト：―" : "コスト：" + Formatter.format(cost) + " PE";

        const levelText = document.createElement("p");
        levelText.textContent = "Lv " + level + "/12";

        const effectText = document.createElement("p");
        effectText.textContent = "効果：" + PlasmaManager.getAutomationUpgradeDescription();

        container.replaceChildren(levelText, effectText, costText, button);
    }

    render() {
        const button = document.querySelector("[data-tab='plasma']");
        const panel = document.querySelector("[data-tab-panel='plasma']");
        const value = document.getElementById("plasma-energy-value");
        const unlocked = PlasmaManager.isUnlocked();

        if (button) button.hidden = !unlocked;
        if (panel) panel.hidden = !unlocked;
        if (value) value.textContent = Formatter.format(PlasmaManager.getEnergy());

        const status = document.getElementById("plasma-status");
        if (status && unlocked) status.textContent = "世界研究システム再構築完了";

        this.renderAutomationUpgrade();
    }
}

export default new PlasmaUI();
