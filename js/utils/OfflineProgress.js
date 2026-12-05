import BigNumber from "../number/BigNumber.js";
import WorldManager from "../world/Manager.js";
import ResourceManager from "../resource/Manager.js";
import ResearchManager from "../research/Manager.js";
import UpgradeManager from "../upgrades/Manager.js";
import eventBus from "../core/eventBus.js";
import StatisticsManager from "../statistics/Manager.js";
import AchievementManager from "../achievements/Manager.js";

class OfflineProgress {
    constructor() {
        this.maxOfflineTime = 86400000;
    }

    saveTimestamp() {
        localStorage.setItem("world_creator_last_time", String(Date.now()));
    }

    getTimestamp() {
        const n = Number(localStorage.getItem("world_creator_last_time"));
        return Number.isFinite(n) && n > 0 ? n : 0;
    }

    calculate() {
        const last = this.getTimestamp();

        if (!last) {
            this.saveTimestamp();
            return 0;
        }

        const seconds = Math.floor(
            Math.min(Math.max(0, Date.now() - last), this.maxOfflineTime) / 1000
        );

        if (seconds <= 0) {
            this.saveTimestamp();
            return 0;
        }

        const world = WorldManager.getActive();

        if (!world) {
            this.saveTimestamp();
            return 0;
        }

        const globalMultiplier = BigNumber.from(ResearchManager.getTotalMultiplier())
            .multiply(UpgradeManager.getTotalMultiplier())
            .multiply(AchievementManager.getTotalMultiplier());

        const elapsedTimeBefore = world.elapsedTime;
        world.advanceElapsedTime(seconds);
        const elapsedTimeAfter = world.elapsedTime;

        const amounts = {};
        let experienceGain = BigNumber.zero();

        ["plant", "metal", "magic"].forEach(id => {
            const productionBefore = world
                .getResourceProduction(id, elapsedTimeBefore)
                .multiply(globalMultiplier);
            const productionAfter = world
                .getResourceProduction(id, elapsedTimeAfter)
                .multiply(globalMultiplier);
            // The growth multiplier is linear in elapsed time, so the
            // endpoint average gives the exact offline production integral.
            const averageProduction = productionBefore.add(productionAfter).divide(2);
            const amount = averageProduction.multiply(seconds);

            if (amount.lessOrEqual(0)) return;

            if (ResourceManager.produce(id, amount)) {
                const resource = ResourceManager.get(id);
                if (resource) resource.production = productionAfter;
                amounts[id] = amount;
                experienceGain = experienceGain.add(amount);
            }
        });

        world.gainExperience(experienceGain);
        StatisticsManager.recordOfflineTime(seconds);
        this.saveTimestamp();

        eventBus.emit("offline:update", { seconds, amounts });
        return seconds;
    }
}

export default new OfflineProgress();
