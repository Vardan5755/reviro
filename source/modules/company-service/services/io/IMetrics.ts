export interface ICompanyMetrics extends IMetric
{
    company_id?: string;
    total_subscription_amount?: number;
}

export interface ILocationMetrics extends IMetric
{
    location_id?: string;
    rating?: number;
}

export interface ICustomerMetrics extends IMetric
{
    customer_id?: string;
}

export interface IMetric
{
    id?: string;
    total_reviews?: number;
    total_trees?: number;
    total_good?: number;
    total_bad?: number;
    rating?: number;
    rating_sum?: number;
    chart_data?: IChartData[];
    created_at?: number;
    updated_at?: number;
}

export interface IChartData
{
    timestamp: number;
    good: number;
    bad: number;
}
