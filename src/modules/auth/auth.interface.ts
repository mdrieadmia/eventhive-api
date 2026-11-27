export interface IUserSignUp {
    name : string;
    email : string;
    password: string;
    role ?: "attendee" | "organizer"
}

export interface IUserLogIn {
    email : string;
    password: string;
}