import { IPeriod } from "@modules/payment-service/services/io/ISubscription";
import { IAdversusPayload } from "@modules/user-service/services/io/IAdversus";

/**
 * PaymentUtils class.
 */
export class PaymentUtils
{
    /**
     * Reconstruct periods.
     *
     * @param body - The body.
     * @returns The periods.
     */
    public static reconstructPeriods: (body: Partial<IAdversusPayload>) => IPeriod[] = (body: Partial<IAdversusPayload>): IPeriod[] =>
    {
        const periods: IPeriod[] = [];

        for (let i = 1; i <= 6; i++)
        {
            const period: string = body[`period_${i}`];
            const price_id: string = body[`price_id_${i}`];
            const amount: number = parseInt(body[`amount_${i}`]);

            if (period && price_id)
            {
                periods.push({ period, price_id, amount });
            }
        }

        return periods;
    };
}
