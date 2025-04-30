/**
 * Interface representing the application configuration.
 */
export interface IStripeConfig
{
    secretKeyReviro: string;
    secretKeySocialWave: string;
    startupBoxFee: number;
    product_id: string;
    webhookSecret: string;
}
