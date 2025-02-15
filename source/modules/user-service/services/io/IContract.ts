export interface IContract
{
    id: string;
    template_id: string;
    contract_id: string;
    customer_id: string;
    name: string;
    status: string;
    locale: string;
    email: string;
    mobile: string;
    company_name: string;
    signing_order: string;
    auto_sign: string;
    sign_page_url: string;
    created_at: number;
    updated_at: number;
}

export interface ICreateContract
{
    email: string;
    mobile: string;
    locale: string;
    logo_url: string;
    redirect_url: string;
    company_name: string;
    customer_company: string;
    customer_address: string;
    customer_zip: string;
    customer_city: string;
    customer_country: string;
    customer_name: string;
    customer_vat: string;
    start_date: string;
    period: string;
    amount: number;
    duration: number;
    licence_billing_cycle: string;
    licence_fee: number;
    social_contribution_fee: number;
    location_count: number;
    one_off_price: number;
}

export interface IContractSignedWebhookResponse
{
    status: string;
    secret_token: string;
    data: {
        contract: {
            id: string;
            title: string;
            metadata: string;
            source: string;
            test: string;
            contract_pdf_url: string;
            signers: Array<{
                id: string;
                name: string;
                email: string;
                mobile: string;
                company_name: string;
                events: Array<{
                    event: string;
                    timestamp: string;
                }>;
                signer_field_values: {
                    city: string;
                    preferred_contact: string;
                };
            }>;
        };
    };
}

export interface IContractResponse
{
    status: string;
    data: {
        contract: {
            id: string;
            status: string;
            title: string;
            metadata: string;
            source: string;
            test: string;
            signers: Array<{
                id: string;
                name: string;
                email: string;
                mobile: string;
                redirect_url: string;
                company_name: string;
                sign_page_url: string;
            }>;
        };
    };
}

export enum IEsignatureStatus
{
    QUEUED = "queued"
}

export enum ContractType
{
    YEARLY = "yearly",
    MONTHLY = "monthly"
}

export enum IContractWebhookStatus
{
    ERROR = "error",
    CONTRACT_SIGNED = "contract-signed"
}

export enum IContractStatus
{
    PENDING = "pending",
    SIGNED = "signed",
    FAILED = "failed"
}

export const ContractTemplates: Partial<Record<ContractType, Record<string, string>>> = {
    [ContractType.YEARLY]: {
        template_id: "7fadc328-fe78-4e52-be03-c2a0336189e4"
    },
    [ContractType.MONTHLY]: {
        template_id: "c58fe3d0-d6c4-4139-bad9-a57bc5182f1d"
    }
};
