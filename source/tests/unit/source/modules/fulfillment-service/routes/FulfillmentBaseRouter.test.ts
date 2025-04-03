import {FulfillmentBaseRouter} from "@modules/fulfillment-service/routes/FulfillmentBaseRouter";
import {InstantiationError} from "@errors/InstantiationError";
import {ItemRouter} from "@modules/fulfillment-service/routes/item/ItemRouter";
import {PartnerRouter} from "@modules/fulfillment-service/routes/partner/PartnerRouter";
import {CustomerOrderRouter} from "@modules/fulfillment-service/routes/customer-order/CustomerOrderRouter";
import {OrderRouter} from "../../../../../../modules/fulfillment-service/routes/order/OrderRouter";

jest.mock("express", () => {
    const mockRouterInstance = {
        route: jest.fn(() => ({
            all: jest.fn(),
            get: jest.fn()
        })),
        get: jest.fn(),
        use: jest.fn()
    };

    return {
        Router: jest.fn(() => mockRouterInstance),
        __mockRouterInstance: mockRouterInstance
    };
});

jest.mock("@modules/fulfillment-service/routes/item/ItemRouter", () => ({
    ItemRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/fulfillment-service/routes/partner/PartnerRouter", () => ({
    PartnerRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/fulfillment-service/routes/customer-order/CustomerOrderRouter", () => ({
    CustomerOrderRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("@modules/fulfillment-service/routes/order/OrderRouter", () => ({
    OrderRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

describe("FulfillmentBaseRouter", (): void => {
    beforeEach((): void => {
        jest.clearAllMocks();
    });

    it("should throw an InstantiationError if instantiated directly", (): void => {
        expect((): FulfillmentBaseRouter => new FulfillmentBaseRouter((): void => {
        })).toThrow(InstantiationError);
        expect((): FulfillmentBaseRouter => new FulfillmentBaseRouter((): void => {
        })).toThrow(
            "Error: Instantiation failed: Use FulfillmentBaseRouter.getInstance() instead of new."
        );
    });

    it("should initialize routes correctly", (): void => {
        FulfillmentBaseRouter.getInstance();
        const itemRouterInstance: ItemRouter = ItemRouter.getInstance();
        const partnerRouterInstance: PartnerRouter = PartnerRouter.getInstance();
        const customerOrderRouterInstance: CustomerOrderRouter = CustomerOrderRouter.getInstance();
        const orderRouterInstance: OrderRouter = OrderRouter.getInstance();
        itemRouterInstance.getRouter();
        partnerRouterInstance.getRouter();
        customerOrderRouterInstance.getRouter();
        orderRouterInstance.getRouter()
        const {__mockRouterInstance} = jest.requireMock("express");

        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/item", expect.any(Object));

        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/partner", expect.any(Object));

        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/customer-order", expect.any(Object));
    });

    it("should create and return a singleton instance using getInstance", (): void => {
        const instance1: FulfillmentBaseRouter = FulfillmentBaseRouter.getInstance();
        const instance2: FulfillmentBaseRouter = FulfillmentBaseRouter.getInstance();

        expect(instance1).toBe(instance2);
        expect(instance1.getRouter).toBeDefined();
    });
});
