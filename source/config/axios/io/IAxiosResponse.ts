/**
 * Interface for Axios response
 */
export interface IAxiosResponse
{
    success?: boolean;
    errors?: Error[];
    data?: {} | {}[];
}
