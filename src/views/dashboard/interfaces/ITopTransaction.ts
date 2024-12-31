
export interface ITopTransactionInterface {
    top_five_expenses: TopFive[];
    top_five_incomes:  TopFive[];
}

export interface TopFive {
    value: string;
    name:  string;
}
