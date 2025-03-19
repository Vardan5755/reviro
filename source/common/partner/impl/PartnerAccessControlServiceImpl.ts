import {
    PartnerAccessControlService
} from "@common/partner/PartnerAccessControlService";
import { AuthorizationError } from "@errors/AuthorizationError";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import {
    IUserProfile
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IUser } from "@modules/user-service/services/io/IUser";

export class PartnerAccessControlServiceImpl implements PartnerAccessControlService
{
    /**
     * The singleton instance of `PartnerAccessControlService`.
     *
     * @private
     */
    private static instance: PartnerAccessControlService;

    /**
     * Constructs a new instance of the `PartnerAccessControlService` class.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PartnerAccessControlServiceImpl.getInstance() instead of new.");
        }
    }

    /**
     * Gets the single instance of the PartnerAccessControlService class.
     * @returns The single instance of the PartnerAccessControlService class.
     */
    public static getInstance(): PartnerAccessControlService
    {
        if (!PartnerAccessControlServiceImpl.instance)
        {
            PartnerAccessControlServiceImpl.instance = new PartnerAccessControlServiceImpl(Enforce);
        }

        return PartnerAccessControlServiceImpl.instance;
    }

    /**
     * Filters the data based on the partner ID.
     *
     * @param data - The data to filter.
     * @param userProfile - The user profile data.
     * @param partnerKey - The key to use for filtering.
     * @param excludeUserKey - The key to exclude from filtering.
     * @returns The filtered data.
     */
    public filterByPartner<T extends Record<string, any>>(
        data: T[],
        userProfile: IUserProfile,
        partnerKey: keyof T = "partner_id",
        excludeUserKey?: keyof T
    ): T[]
    {
        if (userProfile.is_external && userProfile.partner_id)
        {
            return data.filter((item: T): boolean =>
                item[partnerKey] === userProfile.partner_id &&
                (!excludeUserKey || item[excludeUserKey] !== userProfile.id)
            );
        }

        return data;
    }

    /**
     * Ensures an external user can only access entities belonging to their partner.
     *
     * @param entity - The entity to check
     * @param userProfile - The user profile containing partner information
     * @param partnerKey - The key in the entity that represents the partner ID
     * @throws AuthorizationError if access is denied
     */
    public enforcePartnerAccess<T extends Record<string, any>>(
        entity: T,
        userProfile: IUserProfile,
        partnerKey: keyof T = "partner_id"
    ): void
    {
        if (userProfile.is_external && userProfile.partner_id && entity[partnerKey] !== userProfile.partner_id)
        {
            throw new AuthorizationError(AuthorizationError.AUTHORIZATION_FAILED, "You are not authorized to access this resource.");
        }
    }

    /**
     * Ensures an external user can only access entities belonging to their partner.
     *
     * @param entity - The entity to check
     * @param userProfile - The user profile containing partner information
     * @param partnersKey - The key in the entity that represents the list of partners
     * @throws AuthorizationError if access is denied
     */
    public enforceMultiPartnerAccess<T extends Record<string, any>>(
        entity: T,
        userProfile: IUserProfile,
        partnersKey: keyof T = "partners"
    ): void
    {
        if (userProfile.is_external)
        {
            const partners: T[keyof T] = entity[partnersKey];

            if (!Array.isArray(partners) || !partners.some((partner: T): boolean => partner.partner_id === userProfile.partner_id))
            {
                throw new AuthorizationError(AuthorizationError.AUTHORIZATION_FAILED, "You are not authorized to access this resource.");
            }
        }
    }

    /**
     * Enforces the partner ID if the user is external.
     *
     * @param user - The user to check.
     * @throws ValidationError if the partner ID is missing for external users.
     */
    public enforcePartnerIdIfExternalUser(user: Partial<IUser>): void
    {
        if (user.is_external)
        {
            if (!user.partner_id)
            {
                throw new ValidationError(ValidationError.INPUT, "Partner ID is required for external users.");
            }
        }

        if (!user.is_external)
        {
            if (user.partner_id)
            {
                throw new ValidationError(ValidationError.INPUT, "Partner ID is not allowed for internal users.");
            }
        }
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
