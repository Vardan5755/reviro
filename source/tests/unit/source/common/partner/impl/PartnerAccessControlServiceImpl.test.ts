import { PartnerAccessControlServiceImpl } from "@common/partner/impl/PartnerAccessControlServiceImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { AuthorizationError } from "@errors/AuthorizationError";
import { IUserProfile } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { PartnerAccessControlService } from "@common/partner/PartnerAccessControlService";

describe("PartnerAccessControlServiceImpl", (): void =>
{
    let service: PartnerAccessControlServiceImpl;
    const userProfile: IUserProfile = {
        id: "1",
        partner_id: "1",
        is_external: true
    } as IUserProfile;

    beforeEach((): void =>
    {
        service = PartnerAccessControlServiceImpl.getInstance();
    });

    describe("constructor", (): void =>
    {
        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): PartnerAccessControlServiceImpl => new PartnerAccessControlServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });

        it("should not throw an error if instantiated via getInstance", (): void =>
        {
            expect((): PartnerAccessControlService => PartnerAccessControlServiceImpl.getInstance()).not.toThrowError();
        });
    });

    describe("filterByPartner", (): void =>
    {
        it("should filter data correctly when user is external", (): void =>
        {
            const data = [
                { partner_id: "1", id: "1", name: "Entity 1" },
                { partner_id: "1", id: "2", name: "Entity 2" },
                { partner_id: "2", id: "1", name: "Entity 3" }
            ];

            const result = service.filterByPartner(data, userProfile);
            expect(result).toEqual([
                { partner_id: "1", id: "1", name: "Entity 1" },
                { partner_id: "1", id: "2", name: "Entity 2" }
            ]);
        });

        it("should return all data if user is not external", (): void =>
        {
            const data = [{ partner_id: 1, id: 1, name: "Entity 1" }];
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: "1",
                is_external: false
            } as IUserProfile;
            const result = service.filterByPartner(data, userProfile);
            expect(result).toEqual(data);
        });
    });

    describe("enforcePartnerAccess", (): void =>
    {
        it("should throw an error if external user tries to access another partner's data", (): void =>
        {
            const entity = { partner_id: 2 };

            expect((): void => service.enforcePartnerAccess(entity, userProfile)).toThrow(AuthorizationError);
        });

        it("should not throw an error if user is internal", (): void =>
        {
            const entity = { partner_id: 1 };
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: "1",
                is_external: false
            } as IUserProfile;

            expect((): void => service.enforcePartnerAccess(entity, userProfile)).not.toThrow();
        });
    });
});
