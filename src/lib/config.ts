const collegeEmailDomain = 'bennett.edu.in';

export const config = {
  collegeEmailDomain,

  isCollegeEmail: (email: string) => email.trim().toLowerCase().endsWith(`@${collegeEmailDomain}`),

  // Where the sign-in email link returns to.
  emailRedirectUrl: `${window.location.origin}/email-confirmed`,
};
