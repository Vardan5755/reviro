import { PaymentUtils } from "@utils/common/PaymentUtils";
import { IAdversusPayload } from "@modules/user-service/services/io/IAdversus";
import { IPeriod } from "@modules/payment-service/services/io/ISubscription";

describe("PaymentUtils", () =>
{
    const body: Partial<IAdversusPayload> = {
        period_1: "monthly",
        amount_1: 100,
        period_2: "quarterly",
        amount_2: 200
    };

    const expected: IPeriod[] = [
        { period: "monthly", amount: 100 },
        { period: "quarterly", amount: 200 }
    ];

    describe("reconstructPeriods", () =>
    {
        it("should return an empty array when no valid periods or amounts are provided", () =>
        {
            const body: Partial<IAdversusPayload> = {};
            const result: IPeriod[] = PaymentUtils.reconstructPeriods(body);
            expect(result).toEqual([]);
        });

        it("should return periods with valid values", () =>
        {
            const result: IPeriod[] = PaymentUtils.reconstructPeriods(body);
            expect(result).toEqual(expected);
        });

        it("should skip invalid periods and amounts", () =>
        {
            const result: IPeriod[] = PaymentUtils.reconstructPeriods(body);
            expect(result).toEqual(expected);
        });
    });
});
