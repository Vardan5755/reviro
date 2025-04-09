import { v4 as uuidv4 } from "uuid";
import { faker } from "@faker-js/faker";
import { CommonValues } from "@tests/config/api-tests/variables.config";
import { LoginTypes } from "@tests/utils/auth/LoginTypes";

export const MockLogin = {
    login_type: LoginTypes.USER_LOGIN,
    email: "superadmin@gmail.com",
    password: "12345678"
};

export const MockLocation = {
    startup_box: true,
    image: "joi.string().allow(Constants.NULL).allow('')",
    place_id: uuidv4(),
    address: faker.location.streetAddress(),
    name: "joi.string().max(Constants.MAX_STRING_LENGTH).required()",
    slug: faker.location.streetAddress(),
    heroboard_name: "joi.string().max(Constants.MAX_STRING_LENGTH).required()",
    link: faker.internet.url(),
    same_as_billing: true,
    is_heroboard_active: true,
    is_initial_fetch: true,
    subscription: {
        mode: "custom",
        duration: "1",
        start_date: 1732737600000,
        trial_duration: "1",
        licence_fee: 49.9,
        currency: "eur",
        price_id: "price_1QEWbkEnVgHngFo4fmcf56w5",
        social_contribution_fee: "1.39",
        licence_billing_cycle: "monthly",
        periods: [
            {
                period: "1",
                price_id: "price_1QEWbkEnVgHngFo4fmcf56w5",
                licence_fee: 49.9
            },
            {
                period: "2",
                licence_fee: 50,
                price_id: "price_1PslAwEnVgHngFo4boijaEfN"
            }
        ]
    },
    locations: [
        {
            name: faker.location.street(),
            heroboard_name: "joi.string().max(Constants.MAX_STRING_LENGTH).required()",
            image: "",
            place_id: uuidv4(),
            address: faker.location.streetAddress(),
            slug: faker.location.streetAddress(),
            link: faker.internet.url(),
            same_as_billing: true,
            startup_box: true,
            shipping: {
                street: "",
                city: "",
                country: "",
                postcode: ""
            }
        },
        {
            name: faker.location.street(),
            heroboard_name: "joi.string().max(Constants.MAX_STRING_LENGTH).required()",
            image: "",
            google_id: "",
            place_id: uuidv4(),
            address: "21 Paronyan poxoc, Yerevan 0015, Armenia",
            slug: faker.location.streetAddress(),
            link: "https://www.facebook.com/TESGlassesandMore",
            same_as_billing: false,
            startup_box: false,
            shipping: {
                street: "",
                city: "",
                country: "",
                postcode: ""
            }
        }
    ]
};

export const MockCompany = {
    name: faker.company.name(),
    website: faker.internet.url(),
    nature_of_business: faker.commerce.department(),
    stripe_account: faker.helpers.arrayElement(CommonValues.STRIPE_ACCOUNT),
    billing: {
        address: faker.location.country(),
        street: faker.location.street(),
        city: faker.location.city(),
        country: faker.location.country(),
        country_code: faker.location.countryCode(),
        postcode: faker.location.zipCode(),
        payment_method: faker.finance.creditCardNumber()
    }
};

export const MockCompanyUpdate = {
    name: "Hello123",
    website: "https://techcorp.com",
    nature_of_business: "Technology",
    id: ""
};

export const MockCustomer = {
    first_name: faker.person.firstName(),
    last_name: faker.person.lastName(),
    name: `${faker.person.firstName()} ${faker.person.lastName()}`,
    title: faker.lorem.word(),
    email: faker.internet.email(),
    password: faker.internet.password(),
    status: "Good",
    phone_number: "+37478945612",
    gender: "male",
    landline_number: "+37478945612",
    source_of_client: "unknown",
    stripe_account: faker.helpers.arrayElement(CommonValues.STRIPE_ACCOUNT),
    responsible_sales_agent: faker.person.fullName(),
    business_goals: [
        "increase revenue",
        "expand market"
    ],
    lead_id: uuidv4(),
    is_active: true,
    onboarding_status: "PAYMENT_METHOD_ATTACHED",
    is_self_onboarded: true,
    customer_call_date: faker.number.int({ min: 1, max: 100 })
};

export const MockCustomerUpdate = {
    first_name: "Hayko",
    last_name: "Hambarcumyan",
    email: faker.internet.email()
};

export const MockReview = {
    first_name: faker.person.firstName(),
    last_name: faker.person.lastName(),
    email: faker.internet.email(),
    rating: faker.number.float({ min: 4, max: 5 }),
    source: faker.helpers.arrayElement(CommonValues.SOURCE),
    text: faker.lorem.text()
};

export const MockReviewUpdate = {
    comment: "Updated review comment",
    is_paid: "true"
};

export const MockUser = {
    google_id: uuidv4(),
    first_name: faker.person.firstName(),
    image: "joi.string().allow(Constants.NULL).allow('')",
    last_name: faker.person.lastName(),
    phone_number: "+37478945612",
    landline_number: "+37478945612",
    email: faker.internet.email(),
    profile_picture: "joi.string().max(Constants.MAX_STRING_LENGTH)",
    password: "password123"
};

export const MockUserUpdate = {
    first_name: "Hayko",
    last_name: "Hambarcumyan",
    email: faker.internet.email()
};

export const MockOnboard = {
    "customer": {
        "gender": "female",
        "first_name": "Jane",
        "last_name": "Doe",
        "phone_number": "1234567890",
        "landline_number": "9876543210",
        "email": faker.internet.email(),
        "title": faker.lorem.word(),
        "source_of_client": "referral",
        "responsible_sales_agent": "John Smith",
        "customer_call_date": 1708949465123,
        "stripe_account": faker.helpers.arrayElement(CommonValues.STRIPE_ACCOUNT),
        "business_goals": [
            "increase revenue",
            "expand market"
        ],
        "lead_id": "lead123",
        "payment_method": "credit card"
    },
    "companies": [
        {
            "name": "Tech Innovations LLC",
            "image": "",
            "website": "https://www.techinnovations.com",
            "nature_of_business": "technology",
            "size": "medium",
            "billing": {
                "address": "123 Tech St",
                "street": "Tech St",
                "city": "San Francisco",
                "country_code": "US",
                "country": "USA",
                "postcode": "94105",
                "vat_number": "VAT123456",
                "payment_method": "credit card"
            },
            "locations": [
                {
                    "name": "something",
                    "image": "",
                    "startup_box": true,
                    "place_id": uuidv4(),
                    "google_id": "google123",
                    "address": "456 Market St",
                    "slug": faker.company.name(),
                    "link": "https://maps.google.com/?q=456+Market+St",
                    "heroboard_name": "heroboard_name",
                    "same_as_billing": false,
                    "shipping": {
                        "street": "Market St",
                        "city": "San Francisco",
                        "country_code": "US",
                        "country": "USA",
                        "postcode": "94105"
                    }
                }
            ],
            "subscription": {
                "duration": 1,
                "currency": "eur",
                "price_id": "price_1QEWbkEnVgHngFo4fmcf56w5",
                "start_date": 1700000000,
                "billing_start_date": 1700100000,
                "trial_duration": 34567899874446,
                "licence_fee": 500,
                "social_contribution_fee": "10%",
                "licence_billing_cycle": "monthly",
                "marketing_materials": "basic",
                "periods": [
                    {
                        "period": "initial",
                        "licence_fee": 50,
                        "price_id": "price_1234",
                        "amount": 50
                    },
                    {
                        "period": "renewal",
                        "licence_fee": 60,
                        "price_id": "price_5678",
                        "amount": 50
                    }
                ]
            }
        }
    ]
};
