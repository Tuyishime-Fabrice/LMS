import { LegalPage } from "@/components/site/LegalPage";

const contents = [
  { id: "introduction", title: "Introduction" },
  { id: "account-registration", title: "Account Registration" },
  { id: "course-enrollment-access", title: "Course Enrollment & Access" },
  { id: "payments-refunds", title: "Payments & Refunds" },
  { id: "user-conduct", title: "User Conduct" },
  { id: "teacher-terms", title: "Teacher Terms" },
  { id: "limitation-of-liability", title: "Limitation of Liability" },
  { id: "account-suspension-termination", title: "Account Suspension & Termination" },
  { id: "governing-law", title: "Governing Law" },
  { id: "changes-to-these-terms", title: "Changes to These Terms" },
  { id: "contact-us", title: "Contact Us" },
];

const TermsOfService = () => (
  <LegalPage title="Terms of service" updated="February 2026" contents={contents}>
      <section>
        <h2 id="introduction">Introduction</h2>
        <p>
          Welcome to DataPlus Learning. These Terms of Service ("Terms") govern your access to and use of our
          learning management platform, including any content, features, and services offered through our website.
          By accessing or using our platform, you agree to be bound by these Terms.
        </p>
        <p>
          Please read these Terms carefully before using our services. If you do not agree with any part of these
          Terms, you may not access or use our platform.
        </p>
      </section>

      <section>
        <h2 id="account-registration">Account Registration</h2>
        <div>
          <p>
            To access certain features of our platform, you must create an account. When registering, you agree to:
          </p>
          <ul>
            <li>Provide accurate, current, and complete information during registration</li>
            <li>Maintain and promptly update your account information</li>
            <li>Keep your password secure and confidential</li>
            <li>Accept responsibility for all activities that occur under your account</li>
            <li>Notify us immediately of any unauthorized use of your account</li>
          </ul>
          <p>
            You must be at least 18 years old, or the age of majority in your jurisdiction, to create an account
            and use our services.
          </p>
        </div>
      </section>

      <section>
        <h2 id="course-enrollment-access">Course Enrollment & Access</h2>
        <div>
          <div>
            <h3>Enrollment</h3>
            <p>
              When you enroll in a course or purchase a bundle, you are granted a limited, non-exclusive,
              non-transferable license to access and view the course content for your personal, non-commercial
              educational purposes.
            </p>
          </div>

          <div>
            <h3>Course Content</h3>
            <ul>
              <li>All course materials are the intellectual property of DataPlus Learning or respective instructors</li>
              <li>You may not reproduce, distribute, modify, or create derivative works from our content</li>
              <li>Access to course content may be time-limited based on your enrollment type</li>
              <li>We reserve the right to update, modify, or remove course content at any time</li>
            </ul>
          </div>

          <div>
            <h3>Certificates</h3>
            <p>
              Certificates of completion are issued upon meeting all course requirements. Certificates represent
              course completion and do not constitute accredited academic credentials unless explicitly stated.
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2 id="payments-refunds">Payments & Refunds</h2>
        <div>
          <div>
            <h3>Payment Terms</h3>
            <ul>
              <li>All prices are displayed in Rwandan Francs (RWF) or US Dollars (USD) as indicated</li>
              <li>Payments are processed securely through our authorized payment partners (MTN MoMo, Card)</li>
              <li>You agree to pay all fees associated with your selected courses or bundles</li>
              <li>Prices may change at any time, but changes will not affect existing enrollments</li>
            </ul>
          </div>

          <div>
            <h3>Refund Policy</h3>
            <p>
              Refund requests must be submitted within 7 days of purchase. Refunds are considered on a case-by-case
              basis and may not be available if you have accessed a significant portion of the course content.
              To request a refund, please contact our support team.
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2 id="user-conduct">User Conduct</h2>
        <p>
          When using our platform, you agree not to:
        </p>
        <ul>
          <li>Share your account credentials with others or allow others to access your account</li>
          <li>Copy, distribute, or share course materials without authorization</li>
          <li>Use the platform for any illegal or unauthorized purpose</li>
          <li>Harass, bully, or intimidate other users, teachers, or staff</li>
          <li>Submit false or misleading information, including assignments or assessments</li>
          <li>Attempt to interfere with the platform's security or proper functioning</li>
          <li>Use automated tools (bots, scrapers) to access or collect data from the platform</li>
          <li>Engage in academic dishonesty, plagiarism, or cheating</li>
        </ul>
        <p>
          Violation of these rules may result in suspension or termination of your account without refund.
        </p>
      </section>

      <section>
        <h2 id="teacher-terms">Teacher Terms</h2>
        <div>
          <p>
            If you register as a teacher on our platform, the following additional terms apply:
          </p>
          <ul>
            <li>Teacher accounts are subject to an approval process by our administration</li>
            <li>You are responsible for the accuracy and quality of the content you create and upload</li>
            <li>You grant DataPlus Learning a license to display, distribute, and promote your course content on our platform</li>
            <li>You retain ownership of your original content but agree it may be used for platform purposes</li>
            <li>You must comply with our content guidelines and respond to student inquiries in a timely manner</li>
          </ul>
        </div>
      </section>

      <section>
        <h2 id="limitation-of-liability">Limitation of Liability</h2>
        <div>
          <p>
            To the fullest extent permitted by law:
          </p>
          <ul>
            <li>Our platform is provided "as is" and "as available" without warranties of any kind</li>
            <li>We do not guarantee uninterrupted or error-free access to our services</li>
            <li>We are not liable for any indirect, incidental, special, or consequential damages</li>
            <li>Our total liability shall not exceed the amount you paid for the specific service in question</li>
            <li>We are not responsible for the actions or content of third-party services linked to our platform</li>
          </ul>
        </div>
      </section>

      <section>
        <h2 id="account-suspension-termination">Account Suspension & Termination</h2>
        <p>
          We reserve the right to suspend or terminate your account at our sole discretion, with or without notice,
          for conduct that we believe violates these Terms, is harmful to other users, or is otherwise objectionable.
          Upon termination, your right to access the platform and any enrolled courses will immediately cease.
        </p>
      </section>

      <section>
        <h2 id="governing-law">Governing Law</h2>
        <p>
          These Terms shall be governed by and construed in accordance with the laws of the Republic of Rwanda,
          without regard to its conflict of law provisions. Any disputes arising under these Terms shall be subject
          to the exclusive jurisdiction of the courts of Rwanda.
        </p>
      </section>

      <section>
        <h2 id="changes-to-these-terms">Changes to These Terms</h2>
        <p>
          We may update these Terms from time to time. We will notify you of any material changes by posting the
          updated Terms on this page and updating the "Last updated" date. Your continued use of the platform after
          any changes constitutes your acceptance of the new Terms.
        </p>
      </section>

      <section>
        <h2 id="contact-us">Contact Us</h2>
        <p>
          If you have any questions about these Terms of Service, please contact us:
        </p>
        <div>
          <p><strong>Email:</strong> info@dataplusrwanda.com</p>
          <p><strong>Address:</strong> DataPlus Labs, Kigali, Rwanda</p>
        </div>
      </section>
  </LegalPage>
);

export default TermsOfService;
