// Static seed / reference data used by the backend for computations.
// This is real content served through real API routes — not fake UI mock state.

const CAREERS = [
  { id: 'ai-eng', title: 'AI Engineer', icon: '🤖', desc: 'Build intelligent systems & ML models',
    requiredSkills: ['Python', 'Machine Learning', 'SQL', 'Deep Learning', 'Docker', 'TensorFlow', 'AWS', 'Git'] },
  { id: 'data-analyst', title: 'Data Analyst', icon: '📊', desc: 'Turn data into decisions',
    requiredSkills: ['SQL', 'Excel', 'Python', 'Power BI', 'Statistics', 'Tableau', 'Git'] },
  { id: 'full-stack', title: 'Full Stack Developer', icon: '🧩', desc: 'Ship end-to-end products',
    requiredSkills: ['JavaScript', 'React', 'Node.js', 'SQL', 'Git', 'Docker', 'AWS', 'REST APIs'] },
  { id: 'data-sci', title: 'Data Scientist', icon: '🧪', desc: 'Research-driven modeling & insight',
    requiredSkills: ['Python', 'Machine Learning', 'Statistics', 'SQL', 'Deep Learning', 'Pandas', 'Git'] },
  { id: 'devops', title: 'DevOps Engineer', icon: '⚙️', desc: 'Automate & scale infrastructure',
    requiredSkills: ['Docker', 'Kubernetes', 'AWS', 'Linux', 'CI/CD', 'Git', 'Python'] },
  { id: 'ux', title: 'Product Designer', icon: '🎨', desc: 'Design delightful experiences',
    requiredSkills: ['Figma', 'UI Design', 'UX Research', 'Prototyping', 'Design Systems'] },
];

// Master skill dictionary used to extract skills out of raw resume text.
// Keys are canonical skill names; values are regex-friendly synonyms to search for.
const SKILL_DICTIONARY = {
  'Python': ['python'],
  'SQL': ['sql', 'mysql', 'postgresql', 'postgres', 'sqlite'],
  'Machine Learning': ['machine learning', ' ml ', 'scikit-learn', 'sklearn'],
  'Deep Learning': ['deep learning', 'neural network', 'cnn', 'rnn', 'pytorch', 'tensorflow'],
  'Docker': ['docker', 'container'],
  'TensorFlow': ['tensorflow', 'tf.keras', 'keras'],
  'AWS': ['aws', 'amazon web services', 'ec2', 's3 bucket', 'lambda'],
  'Git': ['git', 'github', 'gitlab', 'version control'],
  'Excel': ['excel', 'spreadsheet'],
  'Power BI': ['power bi', 'powerbi'],
  'Statistics': ['statistics', 'statistical analysis', 'regression', 'hypothesis testing'],
  'Tableau': ['tableau'],
  'JavaScript': ['javascript', 'js ', 'es6', 'typescript'],
  'React': ['react', 'reactjs', 'react.js'],
  'Node.js': ['node.js', 'nodejs', 'node js', 'express.js', 'express'],
  'REST APIs': ['rest api', 'restful', 'api design'],
  'Pandas': ['pandas', 'numpy', 'dataframe'],
  'Kubernetes': ['kubernetes', 'k8s'],
  'Linux': ['linux', 'unix', 'bash', 'shell scripting'],
  'CI/CD': ['ci/cd', 'continuous integration', 'jenkins', 'github actions'],
  'Figma': ['figma'],
  'UI Design': ['ui design', 'user interface'],
  'UX Research': ['ux research', 'user research', 'usability testing'],
  'Prototyping': ['prototyping', 'wireframe'],
  'Design Systems': ['design system'],
};

// Builds a real, always-valid YouTube search URL for a course title — safer
// and more honest than hardcoding a specific video/playlist ID, which could
// be wrong or go dead over time.
const ytSearch = (query) => `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

// yt/docs/practice are { label, url } so the Study Resources cards can link
// to real, working destinations. notes/quiz/project stay plain text — they
// describe generated in-app study aids, not real external files, so there's
// no honest URL to attach to them.
const RESOURCES_BY_SKILL = {
  'Python': { yt: { label: 'CS Dojo — Python Full Course', url: ytSearch('CS Dojo Python Full Course') }, notes: 'Python Cheatsheet + Notes', docs: { label: 'docs.python.org', url: 'https://docs.python.org/3/' }, practice: { label: 'LeetCode Python Track', url: 'https://leetcode.com/problemset/?topicSlugs=python' }, quiz: '12 Quizzes · 180 Qs', project: 'CLI Expense Tracker' },
  'SQL': { yt: { label: 'freeCodeCamp — SQL for Beginners', url: ytSearch('freeCodeCamp SQL for Beginners') }, notes: 'SQL Cheatsheet + Joins Guide', docs: { label: 'PostgreSQL Docs', url: 'https://www.postgresql.org/docs/' }, practice: { label: 'StrataScratch SQL Set', url: 'https://www.stratascratch.com/' }, quiz: '8 Quizzes · 120 Qs', project: 'E-commerce Query Dashboard' },
  'Machine Learning': { yt: { label: 'Andrew Ng — ML Specialization', url: ytSearch('Andrew Ng Machine Learning Specialization') }, notes: 'ML Concepts Notes', docs: { label: 'scikit-learn Docs', url: 'https://scikit-learn.org/stable/' }, practice: { label: 'Kaggle Learn ML', url: 'https://www.kaggle.com/learn' }, quiz: '15 Quizzes · 210 Qs', project: 'House Price Predictor' },
  'Deep Learning': { yt: { label: 'DeepLearning.AI — DL Specialization', url: ytSearch('DeepLearning.AI Deep Learning Specialization') }, notes: 'Neural Nets Notes', docs: { label: 'PyTorch Docs', url: 'https://pytorch.org/docs/stable/' }, practice: { label: 'Kaggle DL Challenges', url: 'https://www.kaggle.com/competitions' }, quiz: '10 Quizzes · 150 Qs', project: 'Image Classifier (CNN)' },
  'Docker': { yt: { label: 'TechWorld with Nana — Docker Course', url: ytSearch('TechWorld with Nana Docker Course') }, notes: 'Docker Command Cheatsheet', docs: { label: 'docs.docker.com', url: 'https://docs.docker.com/' }, practice: { label: 'Play with Docker Labs', url: 'https://labs.play-with-docker.com/' }, quiz: '6 Quizzes · 80 Qs', project: 'Containerize a Flask App' },
  'AWS': { yt: { label: 'freeCodeCamp — AWS Certified Cloud', url: ytSearch('freeCodeCamp AWS Certified Cloud Practitioner') }, notes: 'AWS Services Overview', docs: { label: 'AWS Documentation', url: 'https://docs.aws.amazon.com/' }, practice: { label: 'AWS Skill Builder Labs', url: 'https://skillbuilder.aws/' }, quiz: '9 Quizzes · 130 Qs', project: 'Deploy App on EC2 + S3' },
  'Git': { yt: { label: 'Git & GitHub Crash Course', url: ytSearch('Git and GitHub Crash Course') }, notes: 'Git Commands Notes', docs: { label: 'git-scm.com/doc', url: 'https://git-scm.com/doc' }, practice: { label: 'Learn Git Branching (game)', url: 'https://learngitbranching.js.org/' }, quiz: '5 Quizzes · 60 Qs', project: 'Team Collab Workflow Sim' },
  'TensorFlow': { yt: { label: 'TensorFlow 2.0 Complete Course', url: ytSearch('TensorFlow 2.0 Complete Course') }, notes: 'TensorFlow API Notes', docs: { label: 'tensorflow.org', url: 'https://www.tensorflow.org/' }, practice: { label: 'TensorFlow Playground', url: 'https://playground.tensorflow.org/' }, quiz: '7 Quizzes · 90 Qs', project: 'Digit Recognizer' },
  'Excel': { yt: { label: 'Excel for Data Analysis', url: ytSearch('Excel for Data Analysis Full Course') }, notes: 'Excel Formulas Cheatsheet', docs: { label: 'Microsoft Excel Docs', url: 'https://support.microsoft.com/en-us/excel' }, practice: { label: 'Excel Exercises', url: 'https://exercises.chandoo.org/' }, quiz: '6 Quizzes · 70 Qs', project: 'Budget Tracker Workbook' },
  'Power BI': { yt: { label: 'Power BI Full Course', url: ytSearch('Power BI Full Course') }, notes: 'Power BI DAX Notes', docs: { label: 'Microsoft Power BI Docs', url: 'https://learn.microsoft.com/en-us/power-bi/' }, practice: { label: 'Power BI Sample Reports', url: 'https://learn.microsoft.com/en-us/power-bi/create-reports/sample-datasets' }, quiz: '5 Quizzes · 60 Qs', project: 'Sales Performance Report' },
  'Statistics': { yt: { label: 'Statistics for Data Science', url: ytSearch('Statistics for Data Science Full Course') }, notes: 'Statistics Notes', docs: { label: 'Khan Academy Statistics', url: 'https://www.khanacademy.org/math/statistics-probability' }, practice: { label: 'StatQuest Practice Sets', url: 'https://www.youtube.com/@statquest' }, quiz: '10 Quizzes · 120 Qs', project: 'A/B Test Analysis' },
  'Tableau': { yt: { label: 'Tableau Full Course', url: ytSearch('Tableau Full Course') }, notes: 'Tableau Cheatsheet', docs: { label: 'Tableau Docs', url: 'https://help.tableau.com/current/pro/desktop/en-us/default.htm' }, practice: { label: 'Tableau Public Gallery', url: 'https://public.tableau.com/en-us/s/gallery' }, quiz: '5 Quizzes · 60 Qs', project: 'COVID Dashboard' },
  'JavaScript': { yt: { label: 'JavaScript Full Course', url: ytSearch('JavaScript Full Course for Beginners') }, notes: 'JS Handbook', docs: { label: 'MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript' }, practice: { label: 'JavaScript30', url: 'https://javascript30.com/' }, quiz: '12 Quizzes · 160 Qs', project: 'Todo App' },
  'React': { yt: { label: 'React Full Course', url: ytSearch('React Full Course') }, notes: 'React Hooks Notes', docs: { label: 'react.dev', url: 'https://react.dev/' }, practice: { label: 'React Challenges', url: 'https://www.frontendmentor.io/' }, quiz: '8 Quizzes · 100 Qs', project: 'E-commerce Frontend' },
  'Node.js': { yt: { label: 'Node.js Full Course', url: ytSearch('Node.js Full Course') }, notes: 'Node/Express Notes', docs: { label: 'nodejs.org Docs', url: 'https://nodejs.org/en/docs' }, practice: { label: 'Node.js Exercises', url: 'https://nodeschool.io/' }, quiz: '7 Quizzes · 90 Qs', project: 'REST API Server' },
  'REST APIs': { yt: { label: 'REST API Design Course', url: ytSearch('REST API Design Course') }, notes: 'API Design Notes', docs: { label: 'RESTful API Guidelines', url: 'https://restfulapi.net/' }, practice: { label: 'Design a Public API', url: 'https://restfulapi.net/rest-api-design-tutorial-with-example/' }, quiz: '4 Quizzes · 40 Qs', project: 'Blog API' },
  'Pandas': { yt: { label: 'Pandas Full Course', url: ytSearch('Pandas Full Course Python') }, notes: 'Pandas Cheatsheet', docs: { label: 'pandas.pydata.org', url: 'https://pandas.pydata.org/docs/' }, practice: { label: 'Kaggle Pandas Course', url: 'https://www.kaggle.com/learn/pandas' }, quiz: '6 Quizzes · 80 Qs', project: 'Data Cleaning Pipeline' },
  'Kubernetes': { yt: { label: 'Kubernetes Full Course', url: ytSearch('Kubernetes Full Course') }, notes: 'K8s Command Cheatsheet', docs: { label: 'kubernetes.io Docs', url: 'https://kubernetes.io/docs/home/' }, practice: { label: 'Kubernetes Basics Tutorial', url: 'https://kubernetes.io/docs/tutorials/kubernetes-basics/' }, quiz: '6 Quizzes · 70 Qs', project: 'Deploy Multi-container App' },
  'Linux': { yt: { label: 'Linux Command Line Full Course', url: ytSearch('Linux Command Line Full Course') }, notes: 'Linux Commands Cheatsheet', docs: { label: 'Linux Man Pages', url: 'https://man7.org/linux/man-pages/' }, practice: { label: 'OverTheWire Bandit', url: 'https://overthewire.org/wargames/bandit/' }, quiz: '8 Quizzes · 100 Qs', project: 'Shell Automation Script' },
  'CI/CD': { yt: { label: 'CI/CD Pipeline Tutorial', url: ytSearch('CI CD Pipeline Tutorial') }, notes: 'CI/CD Concepts Notes', docs: { label: 'GitHub Actions Docs', url: 'https://docs.github.com/en/actions' }, practice: { label: 'Build a Pipeline', url: 'https://docs.github.com/en/actions/quickstart' }, quiz: '4 Quizzes · 50 Qs', project: 'Automated Deploy Pipeline' },
  'Figma': { yt: { label: 'Figma Full Course', url: ytSearch('Figma Full Course for Beginners') }, notes: 'Figma Shortcuts Cheatsheet', docs: { label: 'Figma Help Center', url: 'https://help.figma.com/' }, practice: { label: 'Daily UI Challenge', url: 'https://www.dailyui.co/' }, quiz: '5 Quizzes · 50 Qs', project: 'Mobile App Redesign' },
  'UI Design': { yt: { label: 'UI Design Fundamentals', url: ytSearch('UI Design Fundamentals Course') }, notes: 'UI Principles Notes', docs: { label: 'Material Design Guidelines', url: 'https://m3.material.io/' }, practice: { label: 'Daily UI Challenge', url: 'https://www.dailyui.co/' }, quiz: '5 Quizzes · 60 Qs', project: 'Landing Page Redesign' },
  'UX Research': { yt: { label: 'UX Research Methods Course', url: ytSearch('UX Research Methods Course') }, notes: 'UX Research Notes', docs: { label: 'Nielsen Norman Group', url: 'https://www.nngroup.com/articles/' }, practice: { label: 'Conduct a Usability Test', url: 'https://www.nngroup.com/articles/usability-testing-101/' }, quiz: '4 Quizzes · 40 Qs', project: 'User Research Report' },
  'Prototyping': { yt: { label: 'Rapid Prototyping Course', url: ytSearch('Rapid Prototyping Figma Course') }, notes: 'Prototyping Notes', docs: { label: 'Figma Prototyping Docs', url: 'https://help.figma.com/hc/en-us/sections/360003814193-Prototyping-basics' }, practice: { label: 'Prototype a Flow', url: 'https://www.figma.com/prototyping/' }, quiz: '3 Quizzes · 30 Qs', project: 'Clickable App Prototype' },
  'Design Systems': { yt: { label: 'Design Systems Course', url: ytSearch('Design Systems Course') }, notes: 'Design Systems Notes', docs: { label: 'Design Systems Repo Examples', url: 'https://designsystemsrepo.com/' }, practice: { label: 'Build a Component Library', url: 'https://storybook.js.org/' }, quiz: '4 Quizzes · 40 Qs', project: 'Component Library in Figma' },
};

const PROJECTS = {
  Beginner: [{ name: 'Sales Dashboard', desc: 'Interactive dashboard from retail sales data', tags: ['Excel', 'Power BI'] }],
  Intermediate: [{ name: 'Netflix Data Analysis', desc: 'Exploratory analysis + viz of content trends', tags: ['Python', 'Pandas'] }],
  Advanced: [{ name: 'Customer Churn Prediction', desc: 'End-to-end ML pipeline with deployment', tags: ['ML', 'Flask', 'Docker'] }],
};

// Starter code templates per question per language. Questions that only make
// sense in one language (e.g. the SQL question) only define that language.
const CODING_QUESTIONS = [
  {
    id: 1, title: 'Two Sum', diff: 'Easy', lang: 'Python',
    prompt: 'Given an array of integers nums and an integer target, return indices of the two numbers that add up to target.',
    starters: {
      Python: 'def two_sum(nums, target):\n    # your code here\n    pass\n',
      Java: 'class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // your code here\n        return new int[]{};\n    }\n}\n',
      C: '#include <stdio.h>\n\nint* twoSum(int* nums, int numsSize, int target, int* returnSize) {\n    // your code here\n    *returnSize = 0;\n    return NULL;\n}\n',
      'C++': '#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // your code here\n        return {};\n    }\n};\n',
      'C#': 'public class Solution {\n    public int[] TwoSum(int[] nums, int target) {\n        // your code here\n        return new int[]{};\n    }\n}\n',
    },
  },
  {
    id: 2, title: 'Longest Substring Without Repeating Characters', diff: 'Medium', lang: 'Python',
    prompt: 'Given a string s, find the length of the longest substring without repeating characters.',
    starters: {
      Python: 'def length_of_longest_substring(s):\n    # your code here\n    pass\n',
      Java: 'class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        // your code here\n        return 0;\n    }\n}\n',
      C: '#include <string.h>\n\nint lengthOfLongestSubstring(char* s) {\n    // your code here\n    return 0;\n}\n',
      'C++': '#include <string>\nusing namespace std;\n\nclass Solution {\npublic:\n    int lengthOfLongestSubstring(string s) {\n        // your code here\n        return 0;\n    }\n};\n',
      'C#': 'public class Solution {\n    public int LengthOfLongestSubstring(string s) {\n        // your code here\n        return 0;\n    }\n}\n',
    },
  },
  {
    id: 3, title: 'SQL: Second Highest Salary', diff: 'Medium', lang: 'SQL',
    prompt: 'Write a query to find the second highest salary from the Employee table. Return NULL if none exists.',
    starters: {
      SQL: '-- Employee(id INT, salary INT)\nSELECT (\n  SELECT DISTINCT salary\n  FROM Employee\n  ORDER BY salary DESC\n  LIMIT 1 OFFSET 1\n) AS SecondHighestSalary;\n',
    },
    // Real schema + sample rows, silently prepended before the student's
    // query when they hit Run — so "Run Code" executes against an actual
    // SQLite database (via Judge0), not a fake canned result.
    sqlSeed: 'CREATE TABLE Employee (id INTEGER PRIMARY KEY, salary INTEGER);\nINSERT INTO Employee (id, salary) VALUES (1, 100), (2, 200), (3, 300);\n',
  },
  {
    id: 4, title: 'Merge K Sorted Lists', diff: 'Hard', lang: 'Java',
    prompt: 'Merge k sorted linked lists into one sorted linked list.',
    starters: {
      Python: 'class ListNode:\n    def __init__(self, val=0, next=None):\n        self.val = val\n        self.next = next\n\ndef merge_k_lists(lists):\n    # your code here\n    pass\n',
      Java: 'class Solution {\n    public ListNode mergeKLists(ListNode[] lists) {\n        // your code here\n        return null;\n    }\n}\n',
      C: 'struct ListNode {\n    int val;\n    struct ListNode *next;\n};\n\nstruct ListNode* mergeKLists(struct ListNode** lists, int listsSize) {\n    // your code here\n    return NULL;\n}\n',
      'C++': 'struct ListNode {\n    int val;\n    ListNode *next;\n    ListNode() : val(0), next(nullptr) {}\n};\n\nclass Solution {\npublic:\n    ListNode* mergeKLists(vector<ListNode*>& lists) {\n        // your code here\n        return nullptr;\n    }\n};\n',
      'C#': 'public class ListNode {\n    public int val;\n    public ListNode next;\n}\n\npublic class Solution {\n    public ListNode MergeKLists(ListNode[] lists) {\n        // your code here\n        return null;\n    }\n}\n',
    },
  },
  {
    id: 5, title: 'Valid Parentheses', diff: 'Easy', lang: 'Python',
    prompt: "Given a string s containing '()[]{}', determine if the input string is valid (brackets close in the right order).",
    starters: {
      Python: 'def is_valid(s):\n    # your code here\n    pass\n',
      Java: 'class Solution {\n    public boolean isValid(String s) {\n        // your code here\n        return false;\n    }\n}\n',
      C: '#include <stdbool.h>\n\nbool isValid(char* s) {\n    // your code here\n    return false;\n}\n',
      'C++': '#include <string>\nusing namespace std;\n\nclass Solution {\npublic:\n    bool isValid(string s) {\n        // your code here\n        return false;\n    }\n};\n',
      'C#': 'public class Solution {\n    public bool IsValid(string s) {\n        // your code here\n        return false;\n    }\n}\n',
    },
  },
  {
    id: 6, title: 'Median of Two Sorted Arrays', diff: 'Hard', lang: 'C++',
    prompt: 'Given two sorted arrays nums1 and nums2, return the median of the two sorted arrays.',
    starters: {
      Python: 'def find_median_sorted_arrays(nums1, nums2):\n    # your code here\n    pass\n',
      Java: 'class Solution {\n    public double findMedianSortedArrays(int[] nums1, int[] nums2) {\n        // your code here\n        return 0.0;\n    }\n}\n',
      C: 'double findMedianSortedArrays(int* nums1, int nums1Size, int* nums2, int nums2Size) {\n    // your code here\n    return 0.0;\n}\n',
      'C++': '#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    double findMedianSortedArrays(vector<int>& nums1, vector<int>& nums2) {\n        // your code here\n        return 0.0;\n    }\n};\n',
      'C#': 'public class Solution {\n    public double FindMedianSortedArrays(int[] nums1, int[] nums2) {\n        // your code here\n        return 0.0;\n    }\n}\n',
    },
  },
];

const COMPANIES = [
  { name: 'Infosys', rounds: 4, questions: 120, salary: '₹4.5–6.5 LPA', process: ['Online Assessment', 'Technical Interview', 'HR Round', 'Offer'], requiredSkills: ['SQL', 'Java', 'Git'] },
  { name: 'Google', rounds: 5, questions: 340, salary: '₹28–45 LPA', process: ['Phone Screen', 'Technical (x3)', 'Googleyness', 'Hiring Committee'], requiredSkills: ['Python', 'Machine Learning', 'SQL', 'AWS'] },
  { name: 'Amazon', rounds: 4, questions: 280, salary: '₹20–32 LPA', process: ['OA', 'Technical (x2)', 'Bar Raiser', 'Offer'], requiredSkills: ['AWS', 'SQL', 'Python', 'Docker'] },
  { name: 'Microsoft', rounds: 4, questions: 250, salary: '₹22–35 LPA', process: ['OA', 'Technical (x2)', 'As Appropriate', 'Offer'], requiredSkills: ['SQL', 'Python', 'Git', 'AWS'] },
  { name: 'TCS', rounds: 3, questions: 95, salary: '₹3.6–7 LPA', process: ['NQT', 'Technical', 'HR'], requiredSkills: ['SQL', 'Git'] },
  { name: 'Accenture', rounds: 3, questions: 110, salary: '₹4.5–6 LPA', process: ['Cognitive+Technical', 'Coding', 'HR'], requiredSkills: ['Python', 'SQL'] },
  { name: 'Wipro', rounds: 3, questions: 105, salary: '₹3.5–6.5 LPA', process: ['Online Assessment', 'Technical', 'HR'], requiredSkills: ['Java', 'SQL', 'Git'] },
  { name: 'Cognizant', rounds: 3, questions: 115, salary: '₹4–6.75 LPA', process: ['Aptitude + Coding', 'Technical', 'HR'], requiredSkills: ['Java', 'SQL', 'JavaScript'] },
  { name: 'HCLTech', rounds: 3, questions: 90, salary: '₹3.5–6 LPA', process: ['Online Test', 'Technical', 'HR'], requiredSkills: ['Java', 'SQL', 'Linux'] },
  { name: 'Capgemini', rounds: 4, questions: 120, salary: '₹4–7.5 LPA', process: ['Pseudocode + Game Round', 'Communication Test', 'Technical', 'HR'], requiredSkills: ['Java', 'SQL', 'Python'] },
  { name: 'Tech Mahindra', rounds: 3, questions: 85, salary: '₹3.25–5.5 LPA', process: ['Aptitude + Essay', 'Technical', 'HR'], requiredSkills: ['Java', 'SQL'] },
  { name: 'Deloitte', rounds: 4, questions: 100, salary: '₹4.5–8 LPA', process: ['Online Test', 'Group Discussion', 'Technical', 'HR'], requiredSkills: ['SQL', 'Python', 'Excel'] },
  { name: 'IBM', rounds: 3, questions: 95, salary: '₹4.5–9 LPA', process: ['Cognitive Games + Coding', 'Technical', 'HR'], requiredSkills: ['Python', 'Linux', 'SQL', 'Docker'] },
  { name: 'Zoho', rounds: 4, questions: 160, salary: '₹5.5–10 LPA', process: ['Written Aptitude + C', 'Basic Programming', 'Advanced Programming', 'HR'], requiredSkills: ['Java', 'JavaScript', 'SQL'] },
  { name: 'Oracle', rounds: 4, questions: 190, salary: '₹12–20 LPA', process: ['Online Assessment', 'Technical (x2)', 'Hiring Manager', 'HR'], requiredSkills: ['Java', 'SQL', 'Linux'] },
  { name: 'Flipkart', rounds: 4, questions: 230, salary: '₹18–32 LPA', process: ['Coding OA', 'Machine Coding', 'Problem Solving', 'Hiring Manager'], requiredSkills: ['Java', 'SQL', 'REST APIs', 'Docker'] },
  // Startups. Descriptions come from each company's own public profile.
  // None of them publish salaries or interview rounds, so salary says so
  // and the process shown is the common startup format, labelled as such.
  { name: 'Brainovision', type: 'Startup', fullName: 'Brainovision Solutions India Pvt Ltd', about: 'Software development, web design and digital solutions. The company also runs training, education consulting and AI services.', rounds: 3, questions: 60, salary: 'Not published', process: ['Online test', 'Technical interview', 'HR'], processNote: 'Common startup format. The company does not publish its interview rounds.', requiredSkills: ['Python', 'JavaScript', 'React', 'SQL'] },
  { name: 'Sky Web Technologies', type: 'Startup', fullName: 'Sky Web Technologies', about: 'Web and app development company.', rounds: 3, questions: 60, salary: 'Not published', process: ['Online test', 'Technical interview', 'HR'], processNote: 'Common startup format. The company does not publish its interview rounds.', requiredSkills: ['JavaScript', 'React', 'Node.js', 'SQL'] },
  { name: 'Vstand4U Technologies', type: 'Startup', fullName: 'Vstand4U Technologies Pvt Ltd', about: 'Software development company whose stated mission is giving jobs to freshers and experienced candidates.', rounds: 3, questions: 60, salary: 'Not published', process: ['Online test', 'Technical interview', 'HR'], processNote: 'Common startup format. The company does not publish its interview rounds.', requiredSkills: ['Python', 'JavaScript', 'SQL', 'Git'] },
  { name: 'Value Laden', type: 'Startup', about: 'No public company profile was found online, so this test covers the basics most software startups check: aptitude, reasoning, programming and English.', rounds: 3, questions: 60, salary: 'Not published', process: ['Online test', 'Technical interview', 'HR'], processNote: 'Common startup format. The company does not publish its interview rounds.', requiredSkills: ['Python', 'JavaScript', 'SQL', 'Git'] },
];

const JOBS = [
  { id: 1, company: 'Infosys', role: 'Software Engineer', location: 'Bengaluru', requiredSkills: ['SQL', 'Java', 'Git'] },
  { id: 2, company: 'Accenture', role: 'Python Developer', location: 'Pune', requiredSkills: ['Python', 'SQL', 'Git'] },
  { id: 3, company: 'Google', role: 'Data Analyst', location: 'Hyderabad', requiredSkills: ['SQL', 'Python', 'Statistics', 'Excel'] },
  { id: 4, company: 'Microsoft', role: 'ML Intern', location: 'Remote', requiredSkills: ['Python', 'Machine Learning', 'SQL'] },
];

const INTERVIEW_PREP = {
  Technical: ['Explain time complexity of quicksort.', 'What is a hash map?', 'Difference between REST and GraphQL.'],
  HR: ['Tell me about yourself.', 'Why should we hire you?', 'Where do you see yourself in 5 years?'],
  Coding: ['Reverse a linked list.', 'Find duplicate in array.'],
  Scenario: ['How would you handle a missed deadline?', 'Describe resolving a team conflict.'],
  MCQ: ['What does ACID stand for in databases?', 'Which is not a NoSQL database?'],
};

// Real, structured mock-interview question sets — the rule-based fallback
// used when AI is disabled/unavailable (see lib/interviewQuestions.js), and
// the seed for what the AI is asked to specialize. Each set is shaped the
// way an actual interview is run: one opening question, two role-specific
// technical questions, one behavioral/situational question, and one closing
// question (the interviewer inviting questions back) — never a flat list of
// unrelated trivia. 'general' is used when the student hasn't picked a
// target role yet on the Skill Gap page.
const INTERVIEW_QUESTION_BANK = {
  general: [
    { type: 'intro', q: 'Tell me about yourself.', keywords: ['project', 'experience', 'skill', 'passion', 'college', 'goal'], tip: 'A strong answer connects your background, a real project or skill, and what you\'re working toward — in under two minutes.' },
    { type: 'technical', q: 'Explain a challenging project you worked on and the technical decisions you made.', keywords: ['challenge', 'problem', 'solution', 'result', 'decision', 'learn'], tip: 'Name the specific problem, the option you chose and why, and the outcome — not just what the project was.' },
    { type: 'technical', q: 'What\'s a technical concept you learned recently, and how would you explain it to someone non-technical?', keywords: ['concept', 'explain', 'simple', 'technical', 'understand', 'example'], tip: 'Use a plain-language analogy, then show you also know the precise technical definition.' },
    { type: 'behavioral', q: 'Tell me about a time you had to work with others to get something done under a deadline.', keywords: ['team', 'deadline', 'collaborate', 'communicate', 'result', 'challenge'], tip: 'Cover your specific role in the team, what went wrong or was hard, and the concrete result.' },
    { type: 'closing', q: 'What questions do you have for me about the role or the team?', keywords: ['question', 'team', 'role', 'curious', 'growth', 'culture'], tip: 'Always have at least one genuine question ready — it signals real interest, not just that you memorized answers.' },
  ],
  'ai-eng': [
    { type: 'intro', q: 'Tell me about yourself and what draws you to AI/ML engineering.', keywords: ['project', 'machine learning', 'model', 'python', 'passion', 'goal'], tip: 'Anchor your story in a real ML project or dataset you\'ve worked with, not just interest in the field generally.' },
    { type: 'technical', q: 'Walk me through how you\'d approach overfitting in a model you\'ve trained — what would you check and what would you try?', keywords: ['overfit', 'regularization', 'validation', 'dropout', 'data', 'generalize'], tip: 'Mention checking train vs. validation gap first, then concrete fixes: more data, regularization, dropout, simpler model.' },
    { type: 'technical', q: 'Explain the difference between supervised and unsupervised learning, and give a real example of when you\'d use each.', keywords: ['supervised', 'unsupervised', 'labeled', 'clustering', 'classification', 'example'], tip: 'Ground the definitions in a concrete example for each — e.g. labeled spam classification vs. unlabeled customer segmentation.' },
    { type: 'behavioral', q: 'Tell me about a time a model or project didn\'t perform as expected. What did you do?', keywords: ['debug', 'problem', 'iterate', 'result', 'learn', 'data'], tip: 'Show a methodical debugging process (data quality, features, model choice) rather than just "I tried different things".' },
    { type: 'closing', q: 'What would you want to know about our ML infrastructure or how the team ships models?', keywords: ['question', 'infrastructure', 'team', 'process', 'deploy', 'curious'], tip: 'A question about deployment, monitoring, or team workflow shows you think beyond just training a model.' },
  ],
  'data-analyst': [
    { type: 'intro', q: 'Tell me about yourself and how you got interested in data analysis.', keywords: ['project', 'data', 'sql', 'excel', 'passion', 'goal'], tip: 'Mention a specific dataset or dashboard you\'ve built, not just "I like working with data".' },
    { type: 'technical', q: 'How would you find and handle duplicate or missing values in a messy dataset?', keywords: ['duplicate', 'missing', 'null', 'clean', 'sql', 'group by'], tip: 'Name real techniques — GROUP BY/COUNT to find duplicates, and a clear rule for missing values (drop vs. impute) with reasoning.' },
    { type: 'technical', q: 'Walk me through how you\'d design a dashboard to track a business metric like monthly active users.', keywords: ['dashboard', 'metric', 'kpi', 'visualize', 'tableau', 'trend'], tip: 'Cover the metric definition, the right chart type for trend vs. comparison, and who the dashboard is actually for.' },
    { type: 'behavioral', q: 'Describe a time your analysis changed a decision or surprised a stakeholder.', keywords: ['insight', 'stakeholder', 'decision', 'present', 'impact', 'data'], tip: 'Be specific about the finding, how you presented it, and what actually changed as a result.' },
    { type: 'closing', q: 'What questions do you have about how this team uses data to make decisions?', keywords: ['question', 'team', 'decision', 'curious', 'process', 'data'], tip: 'Ask about how findings get acted on, not just what tools the team uses.' },
  ],
  'full-stack': [
    { type: 'intro', q: 'Tell me about yourself and what got you into full-stack development.', keywords: ['project', 'react', 'node', 'javascript', 'passion', 'goal'], tip: 'Reference something real you\'ve built end-to-end, front and back, not just a course you completed.' },
    { type: 'technical', q: 'Walk me through what happens end-to-end when a user submits a form on a React app backed by a Node.js API.', keywords: ['react', 'node', 'api', 'request', 'database', 'response'], tip: 'Trace the full path: client state, HTTP request, route handler, database call, response, and UI update.' },
    { type: 'technical', q: 'How would you design a REST API for a simple job application tracker, and how would you handle authentication?', keywords: ['rest', 'api', 'endpoint', 'auth', 'database', 'route'], tip: 'Sketch real endpoints and methods (GET/POST/PATCH), plus a concrete auth approach like sessions or JWTs.' },
    { type: 'behavioral', q: 'Tell me about a bug that was hard to track down. How did you find and fix it?', keywords: ['debug', 'bug', 'root cause', 'fix', 'test', 'learn'], tip: 'Describe your actual debugging process — logs, reproducing it, narrowing scope — not just the final fix.' },
    { type: 'closing', q: 'What would you want to know about our tech stack or how the team ships code?', keywords: ['question', 'stack', 'team', 'deploy', 'process', 'curious'], tip: 'A question about code review, deployment cadence, or testing shows you\'re thinking about the day-to-day.' },
  ],
  'data-sci': [
    { type: 'intro', q: 'Tell me about yourself and what draws you to data science.', keywords: ['project', 'data', 'model', 'python', 'passion', 'goal'], tip: 'Anchor it in a real analysis or model you built, including what question it answered.' },
    { type: 'technical', q: 'How would you evaluate whether a classification model is actually good, beyond just accuracy?', keywords: ['precision', 'recall', 'f1', 'confusion matrix', 'imbalance', 'roc'], tip: 'Bring up precision/recall/F1 and mention class imbalance — accuracy alone is a known trap.' },
    { type: 'technical', q: 'Walk me through how you\'d approach a brand-new dataset before building any model.', keywords: ['eda', 'clean', 'distribution', 'feature', 'visualize', 'missing'], tip: 'Describe real EDA steps: checking distributions, missing values, correlations, and obvious data quality issues first.' },
    { type: 'behavioral', q: 'Tell me about a time you had to explain a technical result to a non-technical stakeholder.', keywords: ['explain', 'stakeholder', 'communicate', 'simple', 'insight', 'impact'], tip: 'Show you translated the finding into business impact, not just simplified jargon.' },
    { type: 'closing', q: 'What would you want to know about the kinds of problems this team works on?', keywords: ['question', 'team', 'problem', 'curious', 'process', 'data'], tip: 'Ask about the actual problems the team solves day to day, not just the tools they use.' },
  ],
  devops: [
    { type: 'intro', q: 'Tell me about yourself and what got you interested in DevOps or infrastructure.', keywords: ['project', 'docker', 'ci/cd', 'linux', 'passion', 'goal'], tip: 'Reference a real pipeline, deployment, or infrastructure setup you\'ve worked on.' },
    { type: 'technical', q: 'Walk me through what a CI/CD pipeline for a containerized app might look like, from commit to production.', keywords: ['ci/cd', 'pipeline', 'docker', 'build', 'deploy', 'test'], tip: 'Cover the real stages: build, automated tests, image creation, and a deploy step — not just "it auto-deploys".' },
    { type: 'technical', q: 'How would you debug a service that\'s suddenly using too much memory in production?', keywords: ['monitor', 'logs', 'memory', 'debug', 'kubernetes', 'alert'], tip: 'Mention real tools/steps: checking metrics/logs, recent deploys, and isolating the change that caused it.' },
    { type: 'behavioral', q: 'Tell me about a time an incident or outage happened. What did you do and what changed afterward?', keywords: ['incident', 'outage', 'root cause', 'postmortem', 'fix', 'prevent'], tip: 'Show a real incident-response process: mitigate first, find root cause, then a concrete follow-up to prevent repeats.' },
    { type: 'closing', q: 'What would you want to know about our on-call process or infrastructure setup?', keywords: ['question', 'on-call', 'infrastructure', 'process', 'team', 'curious'], tip: 'Asking about on-call load or infra ownership shows you\'re thinking realistically about the job.' },
  ],
  ux: [
    { type: 'intro', q: 'Tell me about yourself and what draws you to product design.', keywords: ['project', 'design', 'figma', 'user', 'passion', 'goal'], tip: 'Reference a real design project and the user problem it solved, not just tools you know.' },
    { type: 'technical', q: 'Walk me through your process for designing a new feature from a rough idea to a final prototype.', keywords: ['research', 'wireframe', 'prototype', 'figma', 'user', 'iterate'], tip: 'Cover real stages: research/problem framing, wireframes, prototyping, and iterating on feedback.' },
    { type: 'technical', q: 'How do you decide when a design is ready to hand off to engineering?', keywords: ['design system', 'handoff', 'spec', 'consistency', 'review', 'engineering'], tip: 'Mention concrete readiness signals: edge cases covered, spec/redlines, and alignment with the design system.' },
    { type: 'behavioral', q: 'Tell me about a time user feedback or research changed your design significantly.', keywords: ['feedback', 'research', 'iterate', 'user', 'change', 'insight'], tip: 'Be specific about what the feedback was and exactly what you changed because of it.' },
    { type: 'closing', q: 'What would you want to know about how design and engineering collaborate here?', keywords: ['question', 'design', 'engineering', 'collaborate', 'process', 'curious'], tip: 'Asking about the design-to-dev handoff shows you\'ve thought about working cross-functionally.' },
  ],
};

module.exports = {
  CAREERS, SKILL_DICTIONARY, RESOURCES_BY_SKILL, PROJECTS, CODING_QUESTIONS,
  COMPANIES, JOBS, INTERVIEW_PREP, INTERVIEW_QUESTION_BANK,
};
