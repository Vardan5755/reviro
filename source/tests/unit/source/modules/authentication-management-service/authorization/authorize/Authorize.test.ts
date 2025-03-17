import { AuthorizationError } from "@errors/AuthorizationError";
import {
    AuthorizationService
} from "@modules/auth-service/authorization/authorize/AuthorizationService";
import {
    IUserProfile
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IAuthorizedData } from "@utils/http/io/IAuthorizedData";

describe("Authorize", (): void =>
{
    let mockUser: IUserProfile;

    beforeEach((): void =>
    {
        mockUser = {
            id: "123",
            access_token: "access_token_123",
            image: "image",
            login_type: "google",
            first_name: "John",
            last_name: "Doe",
            email: "testuser@example.com",
            groups: [
                {
                    roles: [
                        {
                            role_id: "role_1",
                            name: "admin",
                            is_editable:true,
                            permissions: [{ name: "delete:data", is_editable:true }],
                            created_at: 1609459200000,
                            updated_at: 1609459200000
                        }
                    ],
                    group_id: "",
                    name: "",
                    is_editable:true,
                    created_at: 0,
                    updated_at: 0
                }
            ],
            roles: [
                {
                    role_id: "role_2",
                    name: "user",
                    is_editable:true,
                    permissions: [
                        { name: "read:data", is_editable:true },
                        { name: "write:data", is_editable:true }
                    ],
                    created_at: 1609459200000,
                    updated_at: 1609459200000
                }
            ],
            created_at: 1609459200000,
            updated_at: 1609459200000
        };
    });

    describe("authorize method", (): void =>
    {
        it("should return authorized data when user has all needed permissions", (): void =>
        {
            const result: IAuthorizedData = AuthorizationService.authorize({
                needAny: [
                    "read:data",
                    "write:data"
                ],
                needAll: ["read:data"]
            }, mockUser);

            expect(result).toEqual({
                granted_all: [
                    "read:data",
                    "write:data"
                ],
                verified_user_id: "123",
                granted_self: [],
                username: "testuser@example.com"
            });
        });

        it("should throw ServerError when user is missing required permissions", (): void =>
        {
            const needAll: string[] = [
                "read:data",
                "delete:data"
            ];
            const needAny: string[] = ["create:customer"];

            expect((): void =>
            {
                AuthorizationService.authorize({ needAny, needAll }, mockUser);
            }).toThrowErrorMatchingInlineSnapshot(
                "\"Not authorized for this actions [create:customer].\""
            );
        });

        it("should throw ServerError if there is an error in getting user permissions", (): void =>
        {
            jest.spyOn(AuthorizationService as any, "getUserPermissions").mockImplementationOnce((): never =>
            {
                throw new Error("Error fetching user permissions");
            });

            expect((): void =>
            {
                AuthorizationService.authorize({ needAny: [], needAll: [] }, mockUser);
            }).toThrow("Error fetching user permissions");
        });
    });

    describe("checkPermissions method", (): void =>
    {
        let result: IAuthorizedData;

        it("should return authorized data when user has all required permissions", (): void =>
        {
            const grantedPermissions: string[] = [
                "read:data",
                "write:data"
            ];
            const needAll: string[] = ["read:data"];
            const needAny: string[] = ["write:data"];

            result = AuthorizationService["checkPermissions"](mockUser, grantedPermissions, needAny, needAll);

            expect(result).toEqual({
                granted_all: ["write:data"],
                granted_self: [],
                username: "testuser@example.com",
                verified_user_id: "123"
            });
        });

        it("should throw AuthorizationError if user is missing required 'all' permissions", (): void =>
        {
            const grantedPermissions: string[] = ["read:data"];
            const needAll: string[] = [
                "read:data",
                "write:data"
            ];
            const needAny: string[] = ["write:data"];

            expect((): void =>
            {
                AuthorizationService["checkPermissions"](mockUser, grantedPermissions, needAny, needAll);
            }).toThrow(expect.any(AuthorizationError));
        });

        it("should add permissions to granted_self if they contain AuthConstants.SELF", (): void =>
        {
            const grantedPermissions: string[] = ["read:data:self"];
            const needAll: string[] = [];
            const needAny: string[] = ["read:data:self"];

            result = AuthorizationService["checkPermissions"](mockUser, grantedPermissions, needAny, needAll);

            expect(result.granted_self).toEqual(["read:data:self"]);
            expect(result.granted_all).toEqual([]);
        });

        it("should throw AuthorizationError if no permissions are granted", (): void =>
        {
            const grantedPermissions: string[] = [];
            const needAll: string[] = ["read:data"];
            const needAny: string[] = ["write:data"];

            expect((): void =>
            {
                AuthorizationService["checkPermissions"](mockUser, grantedPermissions, needAny, needAll);
            }).toThrow(expect.any(AuthorizationError));
        });
    });

    describe("getUserPermissions method", (): void =>
    {
        let result: string[];

        it("should return the correct set of unique permissions from roles and groups", (): void =>
        {
            result = AuthorizationService["getUserPermissions"](mockUser);

            expect(result).toEqual(expect.arrayContaining([
                "read:data",
                "write:data",
                "delete:data"
            ]));
            expect(result.length).toBe(3);
        });

        it("should return an empty array if the user has no roles or groups", (): void =>
        {
            mockUser.roles = [];
            mockUser.groups = [];

            result = AuthorizationService["getUserPermissions"](mockUser);
            expect(result).toEqual([]);
        });
    });
});
