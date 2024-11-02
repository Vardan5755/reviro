import {
    UserDataValidator
} from "../../../../../user-management-service/services/validator/UserDataValidator";
import {
    CustomerDataValidator
} from "../../../../../customer-management-service/services/validator/CustomerDataValidator";
import { Service } from "../../../../../../common/service/Service";

export interface IServiceConfig
{
    instance: Service;
    validator: UserDataValidator | CustomerDataValidator;
}
