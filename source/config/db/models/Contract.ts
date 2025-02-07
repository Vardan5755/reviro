import Customer from "@config/db/models/Customer";
import CustomerContracts from "@config/db/models/CustomerContracts";
import { IContract } from "@modules/user-service/services/io/IContract";
import {
    BelongsToMany,
    Column,
    DataType,
    Default,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

interface ContractCreationAttributes extends Omit<IContract, "contract_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Contract.
 */
@Table({ tableName: "contracts", timestamps: false })
export default class Contract extends Model<IContract, ContractCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare contract_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare template_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare name: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare status: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare locale: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare email: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare mobile: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare company_name: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare signing_order: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare auto_sign: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare redirect_url: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare sign_page_url: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    declare created_at: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    declare updated_at: number;

    @BelongsToMany(() => Customer, {
        through: () => CustomerContracts,
        constraints: false
    })
    declare customer: Customer;
}
