import {
    PartnerAccessControlService
} from "@common/partner/PartnerAccessControlService";
import { AuthorizationError } from "@errors/AuthorizationError";
import { InstantiationError } from "@errors/InstantiationError";
import {
    IUserProfile
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { Op, WhereOptions } from "sequelize";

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
    public filterBasedOnPartner<T extends Record<string, any>>(
        data: T[],
        userProfile: IUserProfile,
        partnerKey: keyof T = "partner_id",
        excludeUserKey?: keyof T
    ): T[]
    {
        if (userProfile.partner_id)
        {
            return data.filter((item: T): boolean =>
                item[partnerKey] === userProfile.partner_id &&
                (!excludeUserKey || item[excludeUserKey] !== userProfile.id)
            );
        }

        return data;
    }

    /**
     * Filters the data based on the partner ID.
     *
     * @param data - The data to filter.
     * @param userProfile - The user profile data.
     * @param partnersKey - The key to use for filtering.
     * @param excludeUserKey - The key to exclude from filtering.
     * @returns The filtered data.
     */
    public filterBasedOnPartners<T extends Record<string, any>>(
        data: T[],
        userProfile: IUserProfile,
        partnersKey: keyof T = "partners",
        excludeUserKey?: keyof T
    ): T[]
    {
        if (!userProfile.partner_id)
        {
            return data;
        }

        return data.filter((item: T): boolean =>
        {
            if (excludeUserKey && item[excludeUserKey] === userProfile.id)
            {
                return false;
            }

            const partners: T[keyof T] = item[partnersKey];

            return Array.isArray(partners)
                && partners.some((partner: T): boolean => partner.partner_id === userProfile.partner_id);
        });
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
        if (userProfile.partner_id && entity[partnerKey] !== userProfile.partner_id)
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
        if (userProfile.partner_id)
        {
            const partners: T[keyof T] = entity[partnersKey];

            if (!Array.isArray(partners) || !partners.some((partner: T): boolean => partner.partner_id === userProfile.partner_id))
            {
                throw new AuthorizationError(AuthorizationError.AUTHORIZATION_FAILED, "You are not authorized to access this resource.");
            }
        }
    }

    /**
     * Builds a WHERE clause for partner access control.
     *
     * @param user - The user profile containing partner information
     * @param baseWhere - The base WHERE clause
     * @param partnerKey - The key in the entity that represents the partner ID
     * @param excludeUserKey - The key to exclude from filtering
     * @returns The modified WHERE clause
     */
    public buildPartnerWhere<T extends Record<string, any>>(
        user: IUserProfile,
        baseWhere: WhereOptions<T> = {},
        partnerKey: keyof T = "partner_id",
        excludeUserKey?: keyof T
    ): WhereOptions<T>
    {
        if (!user || !user.partner_id)
        {
            return baseWhere;
        }

        return {
            ...baseWhere,
            [partnerKey]: { [Op.eq]: user.partner_id },
            ...(excludeUserKey && {
                [excludeUserKey]: { [Op.ne]: user.id }
            })
        };
    }

    /**
     * Builds a WHERE clause for multi-partner access control.
     *
     * @param user - The user profile containing partner information
     * @param baseWhere - The base WHERE clause
     * @param partnerKey - The key in the entity that represents the partner ID
     * @returns The modified WHERE clause
     */
    public buildMultiPartnerWhere<T extends Record<string, any>>(
        user: IUserProfile,
        baseWhere: WhereOptions<T> = {},
        partnerKey: keyof T = "partner_id"
    ): WhereOptions<T> | undefined
    {
        if (!user || !user.partner_id)
        {
            return baseWhere;
        }

        return {
            ...baseWhere,
            [partnerKey]: { [Op.eq]: user.partner_id }
        };
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
