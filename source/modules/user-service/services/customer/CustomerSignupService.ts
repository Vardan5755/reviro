import { ICustomer } from "@modules/user-service/services/io/ICustomer";

export interface CustomerSignupService
{
    signup(params: {}): Promise<ICustomer>;

    publishCustomerSignedEvent(customer: ICustomer): Promise<void>;
}
