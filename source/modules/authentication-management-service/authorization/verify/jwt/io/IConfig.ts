import { Service } from "@common/service/Service";
import {
    CustomerDataValidator
} from "@modules/customer-management-service/services/validator/CustomerDataValidator";
import {
    UserDataValidator
} from "@modules/user-management-service/services/user/validator/UserDataValidator";

export interface IServiceConfig
{
    instance: Service;
    validator: UserDataValidator | CustomerDataValidator;
}
