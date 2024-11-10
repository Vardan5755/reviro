import { Service } from "@common/service/Service";
import {
    CustomerDataValidator
} from "@modules/user-management-service/services/customer/validator/CustomerDataValidator";
import {
    UserDataValidator
} from "@modules/user-management-service/services/user/validator/UserDataValidator";

export interface IServiceConfig
{
    instance: Service;
    validator: UserDataValidator | CustomerDataValidator;
}
