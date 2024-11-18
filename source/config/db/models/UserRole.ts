import Role from "@config/db/models/Role";
import User from "@config/db/models/User";
import {
    Column,
    DataType,
    Default,
    ForeignKey,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

@Table({ tableName: "user_roles", timestamps: false })
export default class UserRole extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare user_role_id: string;

    @ForeignKey(() => User)
    @Column({ type: DataType.STRING, allowNull: false })
    declare user_id: string;

    @ForeignKey(() => Role)
    @Column({ type: DataType.STRING, allowNull: false })
    declare role_id: string;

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
}
