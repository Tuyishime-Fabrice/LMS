import { LegalPage } from "@/components/site/LegalPage";

const contents = [
  { id: "introduction", title: "Introduction" },
  { id: "information-we-collect", title: "Information We Collect" },
  { id: "how-we-use-your-information", title: "How We Use Your Information" },
  { id: "information-sharing-and-disclosure", title: "Information Sharing and Disclosure" },
  { id: "data-security", title: "Data Security" },
  { id: "your-privacy-rights", title: "Your Privacy Rights" },
  { id: "cookies-and-tracking-technologies", title: "Cookies and Tracking Technologies" },
  { id: "children-s-privacy", title: "Children's Privacy" },
  { id: "changes-to-this-privacy-policy", title: "Changes to This Privacy Policy" },
  { id: "contact-us", title: "Contact Us" },
];

const PrivacyPolicy = () => (
  <LegalPage title="Privacy policy" updated="January 2025" contents={contents}>
      <section>
        <h2 id="introduction">Introduction</h2>
        <p>
          Welcome to DataPlus Learning. We are committed to protecting your personal information and your right to privacy.
          This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our
          learning management platform.
        </p>
      </section>

      <section>
        <h2 id="information-we-collect">Information We Collect</h2>
        <div>
          <div>
            <h3>Personal Information</h3>
            <p>
              We collect information that you provide directly to us, including:
            </p>
            <ul>
              <li>Name and contact information (email address, phone number)</li>
              <li>Account credentials (username and password)</li>
              <li>Profile information (avatar, bio, educational background)</li>
              <li>Payment information (processed securely through third-party providers)</li>
              <li>Course enrollment and progress data</li>
            </ul>
          </div>

          <div>
            <h3>Automatically Collected Information</h3>
            <p>
              When you access our platform, we automatically collect certain information, including:
            </p>
            <ul>
              <li>Device information (IP address, browser type, operating system)</li>
              <li>Usage data (pages visited, time spent, features used)</li>
              <li>Cookies and similar tracking technologies</li>
            </ul>
          </div>
        </div>
      </section>

      <section>
        <h2 id="how-we-use-your-information">How We Use Your Information</h2>
        <p>
          We use the information we collect to:
        </p>
        <ul>
          <li>Provide, maintain, and improve our services</li>
          <li>Process your course enrollments and track your progress</li>
          <li>Send you important updates, notifications, and educational content</li>
          <li>Respond to your comments, questions, and customer service requests</li>
          <li>Personalize your learning experience</li>
          <li>Analyze usage patterns to improve our platform</li>
          <li>Detect, prevent, and address technical issues and security threats</li>
          <li>Comply with legal obligations</li>
        </ul>
      </section>

      <section>
        <h2 id="information-sharing-and-disclosure">Information Sharing and Disclosure</h2>
        <p>
          We do not sell your personal information. We may share your information in the following circumstances:
        </p>
        <ul>
          <li><strong>With Teachers:</strong> Course instructors can see your enrollment and progress in their courses</li>
          <li><strong>Service Providers:</strong> We share information with third-party vendors who perform services on our behalf</li>
          <li><strong>Legal Requirements:</strong> We may disclose information if required by law or to protect our rights</li>
          <li><strong>Business Transfers:</strong> In connection with any merger, sale, or acquisition of our company</li>
          <li><strong>With Your Consent:</strong> We may share information with your explicit permission</li>
        </ul>
      </section>

      <section>
        <h2 id="data-security">Data Security</h2>
        <p>
          We implement appropriate technical and organizational security measures to protect your personal information
          against unauthorized access, alteration, disclosure, or destruction. These measures include:
        </p>
        <ul>
          <li>Encryption of data in transit and at rest</li>
          <li>Regular security assessments and updates</li>
          <li>Access controls and authentication mechanisms</li>
          <li>Secure data storage with reputable cloud providers</li>
        </ul>
        <p>
          However, no method of transmission over the internet is 100% secure, and we cannot guarantee absolute security.
        </p>
      </section>

      <section>
        <h2 id="your-privacy-rights">Your Privacy Rights</h2>
        <p>
          Depending on your location, you may have the following rights:
        </p>
        <ul>
          <li><strong>Access:</strong> Request access to your personal information</li>
          <li><strong>Correction:</strong> Request correction of inaccurate or incomplete data</li>
          <li><strong>Deletion:</strong> Request deletion of your personal information</li>
          <li><strong>Data Portability:</strong> Request a copy of your data in a portable format</li>
          <li><strong>Opt-Out:</strong> Opt-out of marketing communications</li>
          <li><strong>Withdraw Consent:</strong> Withdraw consent for data processing where applicable</li>
        </ul>
        <p>
          To exercise these rights, please contact us using the information provided below.
        </p>
      </section>

      <section>
        <h2 id="cookies-and-tracking-technologies">Cookies and Tracking Technologies</h2>
        <p>
          We use cookies and similar tracking technologies to track activity on our platform and store certain information.
          You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent. However, if you
          do not accept cookies, you may not be able to use some portions of our service.
        </p>
      </section>

      <section>
        <h2 id="children-s-privacy">Children's Privacy</h2>
        <p>
          Our service is not intended for children under the age of 13. We do not knowingly collect personal information
          from children under 13. If you are a parent or guardian and believe your child has provided us with personal
          information, please contact us so we can delete it.
        </p>
      </section>

      <section>
        <h2 id="changes-to-this-privacy-policy">Changes to This Privacy Policy</h2>
        <p>
          We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new
          Privacy Policy on this page and updating the "Last updated" date. You are advised to review this Privacy
          Policy periodically for any changes.
        </p>
      </section>

      <section>
        <h2 id="contact-us">Contact Us</h2>
        <p>
          If you have any questions about this Privacy Policy or our data practices, please contact us:
        </p>
        <div>
          <p><strong>Email:</strong> privacy@datapluslearning.com</p>
          <p><strong>Address:</strong> DataPlus Learning, 123 Education Street, Learning City, LC 12345</p>
          <p><strong>Phone:</strong> +1 (555) 123-4567</p>
        </div>
      </section>
  </LegalPage>
);

export default PrivacyPolicy;
