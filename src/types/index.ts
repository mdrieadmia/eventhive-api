export type ErrorDetail = {
    field:string;
    message:string;
}

export type Roles = "attendee" | 'organizer'

export const USER_ROLE = {
    attendee : "attendee",
    organizer : "organizer",
} as const;
