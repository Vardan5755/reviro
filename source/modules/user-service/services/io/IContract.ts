export interface IContract
{
    id: string;
    template_id: string;
    contract_id: string;
    customer_id: string;
    name: string;
    locale: string;
    email: string;
    mobile: string;
    company_name: string;
    signing_order: string;
    auto_sign: string;
    redirect_url: string;
    sign_page_url: string;
    created_at: number;
    updated_at: number;
}

export interface ICreateContract
{
    template_id: string;
    email: string;
    mobile: string;
    locale: string;
    logo_url: string;
    company_name: string;
    customer_company: string;
    customer_address: string;
    customer_zip: string;
    customer_city: string;
    customer_country: string;
    customer_name: string;
    customer_vat: string;
    start_date: string;
}

export interface ICreateContractRequest
{
    template_id: string;
    signers: [
        {
            email: string;
            name: string;
            fields: {
                customer_vat: string;
                customer_zip: string;
                customer_city: string;
                customer_leadID: string;
                customer_address: string;
                customer_company: string;
                customer_country: string;
                redirect_url: string;
                sign_now: boolean;
                auto_generate_signer_signature: boolean;
                signed_document_delivery_method: "email" | "sms";
            };
        },
    ];
    test: boolean;
    placeholder_fields: { api_key: string; value: string }[];
    emails: {
        signature_request_subject: string;
        signature_request_text: string;
        final_contract_subject: string;
        final_contract_text: string;
    };
    custom_branding: {
        company_name: string;
        logo_url: string;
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

export const ContractTemplates: Partial<Record<ContractType, Record<string, string>>> = {
    [ContractType.YEARLY]: {
        template_id: "7fadc328-fe78-4e52-be03-c2a0336189e4"
    },
    [ContractType.MONTHLY]: {
        template_id: "c58fe3d0-d6c4-4139-bad9-a57bc5182f1d"
    }
};
