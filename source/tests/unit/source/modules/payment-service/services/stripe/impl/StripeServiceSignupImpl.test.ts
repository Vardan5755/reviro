import {StripeServiceSignupImpl} from "@modules/payment-service/services/stripe/impl/StripeServiceSignupImpl";
import {CustomerServiceImpl} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import {StripeServiceImpl} from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import {PaymentDataValidator} from "@modules/payment-service/services/stripe/validator/PaymentDataValidator";
import {ServerError} from "@errors/ServerError";
import {InstantiationError} from "@errors/InstantiationError";
import {ICreateSignupPayment} from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import {StripeServiceSignup} from "@modules/payment-service/services/stripe/StripeServiceSignup";
import {IStripeEntity, StripeEntityValidationTypes} from "@modules/payment-service/services/stripe/io/IStripe";
import {ValidationError} from "@errors/ValidationError";

jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl");
jest.mock("@modules/payment-service/services/stripe/impl/StripeServiceImpl");

const MockStripe = {
    checkout: {
        sessions: {
            create: jest.fn()
        }
    }
};

describe("StripeServiceSignupImpl", (): void => {
    let instance: StripeServiceSignupImpl;

    const paymentMock = {
        email: "test@example.com",
        stripe_account: "acct_123",
        subscription: {trial_duration: 14},
        price_id: "price_123"
    };

    beforeEach((): void => {
        jest.clearAllMocks();
        instance = StripeServiceSignupImpl.getInstance() as StripeServiceSignupImpl;
    });

    it("should return the same singleton instance", (): void => {
        const another: StripeServiceSignup = StripeServiceSignupImpl.getInstance();
        expect(instance).toBe(another);
    });

    it("should throw error on direct constructor call", (): void => {
        expect((): any => new (StripeServiceSignupImpl as any)((): void => {
        })).toThrow(InstantiationError);
    });


    it("should create checkout session successfully", async (): Promise<void> => {
        const mockCustomer = {
            customer_id: "cus_123",
            companies: [{company_id: "comp_456"}]
        };
        const mockStripeCustomer = {id: "cus_stripe"};
        const mockSession = {id: "cs_test"};

        (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue({
            fetchByEmail: jest.fn().mockResolvedValue(mockCustomer)
        });
        (StripeServiceImpl.getInstance as jest.Mock).mockReturnValue({
            createPlainStripeCustomer: jest.fn().mockResolvedValue(mockStripeCustomer)
        });

        const stripeManagerInstance: any = instance["stripeManager"];
        jest.spyOn(stripeManagerInstance, "stripeClient").mockReturnValue(MockStripe);

        (MockStripe.checkout.sessions.create as jest.Mock).mockResolvedValue(mockSession);

        jest.spyOn(PaymentDataValidator, "checkoutSessionOutputValidate").mockReturnValue({
            value: mockSession,
            error: undefined
        });

        const session: IStripeEntity = await instance.createSignupCheckoutSession({
            ...paymentMock,
            company_id: "",
            customer_id: "",
            phone: ""
        } as ICreateSignupPayment);

        expect(session).toEqual(mockSession);
    });

    it("should handle fetch customer failure", async (): Promise<void> => {
        (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue({
            fetchByEmail: jest.fn().mockRejectedValue(new Error("DB error"))
        });

        await expect(instance.createSignupCheckoutSession({...paymentMock} as ICreateSignupPayment))
            .rejects
            .toThrow(ServerError);
    });

    it("should handle checkout session creation failure", async (): Promise<void> => {
        const mockCustomer = {
            customer_id: "cus_123",
            companies: [{company_id: "comp_456"}]
        };
        const mockStripeCustomer = {id: "cus_stripe"};

        (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue({
            fetchByEmail: jest.fn().mockResolvedValue(mockCustomer)
        });
        (StripeServiceImpl.getInstance as jest.Mock).mockReturnValue({
            createPlainStripeCustomer: jest.fn().mockResolvedValue(mockStripeCustomer)
        });

        jest.spyOn(instance["stripeManager"], "stripeClient").mockReturnValue(MockStripe as any);
        (MockStripe.checkout.sessions.create as jest.Mock).mockRejectedValue(new Error("Stripe failure"));

        await expect(instance.createSignupCheckoutSession({...paymentMock} as ICreateSignupPayment))
            .rejects
            .toThrow(ServerError);
    });

    describe("validate", (): void => {
        const model = {customer_id: "customer_123"};
        const key = StripeEntityValidationTypes.CUSTOMER;

        it("should throw a ValidationError if validation fails", (): void => {
            const validationError = {
                error: {message: "Validation failed"},
                value: null
            };

            jest.spyOn(PaymentDataValidator, "customerOutputValidate").mockReturnValue(validationError as any);

            expect(() => instance.validate(model, key))
                .toThrow(new ValidationError(ValidationError.OUTPUT, "Validation failed"));
        });
    });
});
