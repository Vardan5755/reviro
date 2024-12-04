import { PostgresManager } from "@config/db/PostgresManager";
import { GooglePlacesManager } from "@config/google-places/GooglePlacesManager";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { RedisManager } from "@config/redis/RedisManager";
import {
    ReviewManagementServiceImpl
} from "@modules/review-management-service/services/impl/ReviewManagementServiceImpl";

(async (): Promise<void> =>
{
    try
    {
        await GooglePlacesManager.getInstance().connect();
        await PostgresManager.getInstance().connect();
        await RabbitManager.getInstance().connect();
        await RedisManager.getInstance().connect();

        await ReviewManagementServiceImpl.getInstance().syncPlaceDetails();
        process.send("syncPlaceDetails completed successfully");
    }
    catch (error)
    {
        process.send(`Error: ${error.message}`);
    }
    finally
    {
        process.exit();
    }
})();
