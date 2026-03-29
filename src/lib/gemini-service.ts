import { GoogleGenAI, type ContentListUnion, type GenerateContentResponse } from "@google/genai";

function getStatusCode(error: unknown): unknown {
  if (!error || typeof error !== "object") return undefined;
  const e = error as Record<string, unknown>;
  if (e.status !== undefined) return e.status;
  if (e.code !== undefined) return e.code;
  const nested = e.error;
  if (nested && typeof nested === "object" && "code" in nested) {
    return (nested as Record<string, unknown>).code;
  }
  return undefined;
}

function getErrorMessage(error: unknown): string {
  if (!error || typeof error !== "object") return String(error);
  const e = error as Record<string, unknown>;
  return typeof e.message === "string" ? e.message : "";
}

export interface ResumeData {
  document_type: string;
  is_resume?: boolean;
  message?: string;
  header?: {
    name: string;
    email: string;
    phone: string;
    location: string;
    linkedin?: string;
    website?: string;
    github?: string;
  };
  sections?: {
    summary?: string;
    experience: Array<{
      title: string;
      company: string;
      duration: string;
      description: string;
      achievements: string[];
    }>;
    education: Array<{
      degree: string;
      institution: string;
      year: string;
      gpa?: string;
    }>;
    skills: {
      technical: string[];
      soft: string[];
      languages?: string[];
    };
    certifications?: Array<{
      name: string;
      issuer: string;
      year: string;
    }>;
  };
  ats_analysis?: {
    score: number;
    issues: string[];
    recommendations: string[];
    keyword_matches: string[];
    missing_keywords: string[];
  };
  pro_suggestions?: {
    categories: Array<{
      category: string;
      priority: "Critical" | "High" | "Medium" | "Low";
      suggestions: string[];
      impact: string;
    }>;
    summary: {
      total_categories: number;
      total_suggestions: number;
      potential_score_increase: number;
    };
  };
  score_loss_analysis?: Array<{
    category: string;
    priority: "HIGH" | "MEDIUM" | "LOW";
    points_lost: number;
    completeness_percentage: number;
    current_score: number;
    max_score: number;
    issues_detected: string[];
    action_steps: string[];
  }>;
  ai_improvements?: {
    enhanced_summary: {
      original: string;
      rewrite: string;
    };
    improved_bullet_points: Array<{
      original: string;
      rewrite: string;
    }>;
    grammar_fixes: Array<{
      issue: "grammar" | "vocabulary" | "style";
      original: string;
      rewrite: string;
      explanation: string;
    }>;
    organized_skills: Array<{
      category: string;
      skills: string[];
    }>;
  };
  potential_score_increase?: number;
}

export interface ATSAnalysisResult {
  success: boolean;
  data?: ResumeData;
  error?: string;
  raw_text?: string;
}

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("NEXT_PUBLIC_GEMINI_API_KEY is not set");
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  // Simple sleep helper for backoff delays
  private async sleep(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  // Robust generator with retries and fallback models for transient 5xx overloads
  private async generateWithRetries(
    contents: ContentListUnion,
    // Use widely available, stable text models
    models: string[] = ["gemini-2.5-flash", "gemini-2.0-flash"],
    maxAttemptsPerModel: number = 3
  ): Promise<GenerateContentResponse> {
    const isTransient = (error: unknown): boolean => {
      const status = getStatusCode(error);
      const message = getErrorMessage(error);
      // Treat 5xx or UNAVAILABLE as transient
      return (
        status === 503 || status === 502 || status === 500 ||
        message.includes("UNAVAILABLE") || message.includes("overloaded")
      );
    };

    // Iterate models in order, retrying each on transient errors with exponential backoff
    for (const model of models) {
      let attempt = 0;
      while (attempt < maxAttemptsPerModel) {
        try {
          return await this.ai.models.generateContent({ model, contents });
        } catch (error) {
          attempt += 1;
          if (!isTransient(error) || attempt >= maxAttemptsPerModel) {
            // If not transient or attempts exhausted for this model, either try next model or rethrow
            if (models.indexOf(model) === models.length - 1) {
              throw error;
            }
            break; // move to next model
          }
          const backoffMs = Math.min(8000, 1000 * Math.pow(2, attempt - 1));
          await this.sleep(backoffMs);
        }
      }
    }

    // Should not reach here; throw a generic error just in case
    throw new Error("AI service temporarily unavailable. Please try again later.");
  }

  async processResumeWithGemini(
    extractedText: string,
    fileName: string,
    jobDescription?: string
  ): Promise<ATSAnalysisResult> {
    try {
      const today = new Date();
      const currentYear = today.getFullYear();
      const currentMonth = today.getMonth() + 1; // getMonth() returns 0-11

      const prompt = `
        You are an expert ATS (Applicant Tracking System) parser and resume reviewer.
        
        DOCUMENT NAME: ${fileName}
        
        DOCUMENT TEXT:
        """
        ${extractedText}
        """

        TARGET JOB DESCRIPTION:
        """
        ${jobDescription || "Not provided. Provide a general evaluation."}
        """

        If a target job description is provided, specifically evaluate the resume against this job description. Tailor the keywords, missing keywords, ATS score, recommendations, and pro suggestions based on how well the resume matches the target job description.


        FIRST: Determine if this document is actually a resume or CV. Look for:
        - Personal contact information (name, email, phone)
        - Work experience or employment history
        - Education background
        - Skills or qualifications
        - Professional summary or objective
        
        If this is NOT a resume/CV (e.g., it's a letter, invoice, article, etc.), return:
        {
          "document_type": "not_resume",
          "is_resume": false,
          "message": "This document does not appear to be a resume or CV. Please upload a resume document for analysis."
        }

        If this IS a resume/CV, analyze it and extract information in the following structured format:

        RESUME ANALYSIS:
        Extract all sections and provide ATS compatibility analysis.

        Return the data in JSON format with this structure:
        {
          "document_type": "resume",
          "is_resume": true,
          "header": {
            "name": "Full Name",
            "email": "email@example.com",
            "phone": "phone number",
            "location": "city, state",
            "linkedin": "Extract the LinkedIn profile. MUST RETURN A FULL HTTPS URL formatting e.g., 'https://linkedin.com/in/username'. If only a username is found, reconstruct the full URL. If not present, do not return.",
            "website": "Extract personal website URL. Ensure it starts with https:// if present.",
            "github": "Extract GitHub profile. MUST RETURN A FULL HTTPS URL e.g., 'https://github.com/username'. If only a username, reconstruct the full URL."
          },
          "sections": {
            "summary": "professional summary if present",
            "experience": [
              {
                "title": "Job Title",
                "company": "Company Name",
                "duration": "Duration (e.g., 2020-2022)",
                "description": "Job description",
                "achievements": ["achievement 1", "achievement 2"]
              }
            ],
            "education": [
              {
                "degree": "Degree Name",
                "institution": "Institution Name",
                "year": "Graduation Year",
                "gpa": "GPA if mentioned"
              }
            ],
            "skills": {
              "technical": ["skill1", "skill2"],
              "soft": ["soft skill1", "soft skill2"],
              "languages": ["language1", "language2"]
            },
            "certifications": [
              {
                "name": "Certification Name",
                "issuer": "Issuing Organization",
                "year": "Year obtained"
              }
            ]
          },
          "ats_analysis": {
            "score": 85,
            "issues": ["issue1", "issue2"],
            "recommendations": ["recommendation1", "recommendation2"],
            "keyword_matches": ["keyword1", "keyword2"],
            "missing_keywords": ["missing1", "missing2"]
          },
          "pro_suggestions": {
            "categories": [
              {
                "category": "Header Optimization",
                "priority": "High",
                "suggestions": [
                  "Move contact information to the very top of the resume",
                  "Use a professional email format (firstname.lastname@email.com)",
                  "Include a professional LinkedIn URL",
                  "Add a location that matches job requirements"
                ],
                "impact": "Improves ATS parsing by 25%"
              },
              {
                "category": "Experience Section",
                "priority": "High",
                "suggestions": [
                  "Use action verbs at the beginning of each bullet point",
                  "Include quantifiable achievements with numbers and percentages",
                  "Add industry-specific keywords naturally",
                  "Keep bullet points to 1-2 lines maximum"
                ],
                "impact": "Increases keyword matching by 40%"
              },
              {
                "category": "Skills Section",
                "priority": "Medium",
                "suggestions": [
                  "Create separate sections for technical and soft skills",
                  "Include proficiency levels (Beginner, Intermediate, Expert)",
                  "Add emerging technologies relevant to your field",
                  "Use industry-standard skill names"
                ],
                "impact": "Boosts skill recognition by 30%"
              },
              {
                "category": "Education & Certifications",
                "priority": "Medium",
                "suggestions": [
                  "Add graduation dates in MM/YYYY format",
                  "Include relevant certifications with expiration dates",
                  "List education in reverse chronological order",
                  "Add GPA if above 3.5"
                ],
                "impact": "Enhances qualification matching by 20%"
              },
              {
                "category": "Formatting & Structure",
                "priority": "High",
                "suggestions": [
                  "Use standard fonts (Arial, Calibri, Times New Roman)",
                  "Remove graphics, tables, and complex formatting",
                  "Use simple bullet points instead of custom symbols",
                  "Ensure consistent date formatting throughout"
                ],
                "impact": "Improves parsing accuracy by 35%"
              },
              {
                "category": "Keyword Optimization",
                "priority": "Critical",
                "suggestions": [
                  "Add missing industry keywords identified in analysis",
                  "Include job title variations",
                  "Add technology stack keywords",
                  "Include soft skills that match job requirements"
                ],
                "impact": "Increases ATS score by 15-25 points"
              }
            ],
            "summary": {
              "total_categories": 6,
              "total_suggestions": 24,
              "potential_score_increase": 25
            }
          },
          "potential_score_increase": 8.5,
          "score_loss_analysis": [
            {
              "category": "Work Experience",
              "priority": "MEDIUM",
              "points_lost": 8.0,
              "completeness_percentage": 77,
              "current_score": 27.0,
              "max_score": 35.0,
              "issues_detected": [
                "40% quantified",
                "Progression between roles unclear"
              ],
              "action_steps": [
                "Aim for ~3-6 bullets per role; trim low-impact or repetitive bullets and merge short ones into stronger impact statements.",
                "Clarify promotions, role changes and increasing responsibility to highlight career progression."
              ]
            }
          ],
          "ai_improvements": {
            "enhanced_summary": {
              "original": "The original summary from the resume text",
              "rewrite": "A highly impactful and keyword-optimized AI rewrite of the summary."
            },
            "improved_bullet_points": [
              {
                "original": "Original weakly worded bullet from experience",
                "rewrite": "Strong, action-oriented, and quantified rewrite of that bullet."
              }
            ],
            "grammar_fixes": [
              {
                "issue": "grammar",
                "original": "Original text with poor grammar or tense",
                "rewrite": "Corrected text",
                "explanation": "Explanation of the grammar issue (e.g. inconsistent verb tense)."
              }
            ],
            "organized_skills": [
              {
                "category": "Programming Languages",
                "skills": ["Java", "C++", "Python"]
              },
              {
                "category": "Web Technologies",
                "skills": ["React", "Node.js"]
              }
            ]
          }
        }

        IMPORTANT DATE VALIDATION RULES:
        - Current date is ${currentYear}-${currentMonth
          .toString()
          .padStart(2, "0")}
        - "Present" or "Current" in dates is valid and should not be flagged as future
        - "Dec 2024 to present" is valid if we're in 2024
        - Only flag dates as future if they are clearly beyond the current date
        - Consider month abbreviations (Jan, Feb, Mar, Apr, May, Jun, Jul, Aug, Sep, Oct, Nov, Dec)

        ATS Analysis Guidelines:
        - Score: 0-100 based on ATS compatibility
        - Issues: List specific problems found, but be careful with date validation
        - Recommendations: Provide actionable improvement suggestions
        - Keywords: Extract relevant technical and industry keywords
        - Missing keywords: Suggest important keywords that could be added

        Score Loss Analysis and AI Improvements Guidelines:
        - Provide highly detailed breakdowns of where the resume lost points using the 'score_loss_analysis' array for Work Experience, Education, Skills, Overall Quality & Impact, and Grammar & Language.
        - Ensure that 'potential_score_increase' is strictly a value between 5.0 and 10.0. Break down this exact total across the 'points_lost' in 'score_loss_analysis'.
        - Provide strong, professional AI rewrites for the summary, bullet points, and fix any grammar issues. Categorize skills logically as well.
        - Only provide if document is confirmed to be a resume/CV
        - Analyze the resume and provide specific, actionable suggestions for each category
        - Prioritize suggestions based on their impact on ATS compatibility
        - Focus on practical, implementable changes
        - Consider industry best practices and current ATS requirements
      `;

      const contents = [
        { text: prompt }
      ];

      const response = await this.generateWithRetries(contents, [
        "gemini-2.5-flash",
        "gemini-2.0-flash",
      ]);

      const responseText = response.text || "";
      let structuredData: ResumeData;
      try {
        // Try to parse JSON response
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          structuredData = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error("No valid JSON found");
        }
      } catch (parseError) {
        // Fallback parsing with default pro suggestions
        structuredData = {
          document_type: "resume",
          is_resume: true,
          header: {
            name: "Extracted from document",
            email: "",
            phone: "",
            location: "",
          },
          sections: {
            experience: [],
            education: [],
            skills: {
              technical: [],
              soft: [],
            },
          },
          ats_analysis: {
            score: 50,
            issues: ["Unable to parse structured data"],
            recommendations: ["Please check the document format"],
            keyword_matches: [],
            missing_keywords: [],
          },
          pro_suggestions: {
            categories: [
              {
                category: "Header Optimization",
                priority: "High",
                suggestions: [
                  "Move contact information to the very top of the resume",
                  "Use a professional email format",
                  "Include a professional LinkedIn URL",
                ],
                impact: "Improves ATS parsing by 25%",
              },
              {
                category: "Experience Section",
                priority: "High",
                suggestions: [
                  "Use action verbs at the beginning of each bullet point",
                  "Include quantifiable achievements",
                  "Add industry-specific keywords naturally",
                ],
                impact: "Increases keyword matching by 40%",
              },
            ],
            summary: {
              total_categories: 2,
              total_suggestions: 6,
              potential_score_increase: 15,
            },
          },
        };
      }

      return {
        success: true,
        data: structuredData,
        raw_text: responseText,
      };
    } catch (error) {
      console.error("Error processing resume:", error);
      const status = getStatusCode(error);
      const friendly =
        status === 503
          ? "The AI model is temporarily overloaded. We are retrying automatically; please try again in a moment if it persists."
          : getErrorMessage(error) || "Unknown error occurred";
      return {
        success: false,
        error: friendly,
        raw_text: "",
      };
    }
  }

  async analyzeATSCompatibility(
    resumeData: ResumeData,
    jobKeywords: string[] = []
  ): Promise<ATSAnalysisResult> {
    try {
      const prompt = `
        You are an expert in Applicant Tracking Systems (ATS) and resume parsing.
        
        Your task is to analyze the given resume or CV data for ATS compatibility and provide a detailed evaluation.
        
        ====================
        Resume Data:
        ${JSON.stringify(resumeData, null, 2)}
        ====================
        
        Job Description Keywords (if provided): ${jobKeywords.join(", ")}
        
        Please perform a comprehensive analysis and return the following in JSON format under a key called "ats_analysis":
        
        1. **ATS Compatibility Score** (0-100): A numeric score based on how well the resume follows ATS best practices (formatting, structure, keyword usage, section naming, etc.).
        
        2. **Structural Completeness Check**:
           - Confirm presence of key sections:
             - Contact Information
             - Professional Summary or Objective
             - Work Experience
             - Skills
             - Education
             - Certifications (if available)
           - Note if any major section is missing.
        
        3. **Formatting Issues** (if any):
           - Usage of tables, columns, graphics, images, or non-standard fonts
           - File type concerns (PDF vs DOCX)
           - Unscannable content (e.g., in headers/footers)
        
        4. **Keyword Matching Analysis**:
           - Highlight which job-related keywords are present
           - Identify important missing keywords
           - Provide a match percentage based on provided job keywords
        
        5. **Detected Issues**:
           - List all potential ATS-blocking or ATS-confusing elements
        
        6. **Actionable Recommendations**:
           - Give specific and practical suggestions to improve ATS compatibility
           - Tailor suggestions based on detected formatting or content issues
           - Highlight enhancements in keyword optimization
        
        7. **Summary Verdict**:
           - Clear final judgment: "ATS-Friendly", "Moderately ATS-Compatible", or "Not ATS-Compatible"
           - Brief reasoning based on the overall analysis
        
        Make sure your analysis is accurate, concise, and informative. Return only the JSON with the "ats_analysis" section updated accordingly.
        `;

      const response = await this.generateWithRetries([{ text: prompt }], [
        "gemini-2.5-flash",
        "gemini-2.0-flash",
      ]);

      console.log("Response: ", response);

      let enhancedData: ResumeData;
      try {
        const responseText = response.text || "";
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          enhancedData = JSON.parse(jsonMatch[0]);
        } else {
          // Fallback: enhance existing data
          enhancedData = {
            ...resumeData,
            ats_analysis: {
              ...resumeData.ats_analysis,
              score: Math.min(100, (resumeData.ats_analysis?.score || 50) + 5),
              recommendations: [
                ...(resumeData.ats_analysis?.recommendations || []),
                "Consider tailoring keywords to specific job postings",
              ],
              issues: resumeData.ats_analysis?.issues || [],
              keyword_matches: resumeData.ats_analysis?.keyword_matches || [],
              missing_keywords: resumeData.ats_analysis?.missing_keywords || [],
            },
          };
        }
      } catch (parseError) {
        enhancedData = resumeData;
      }

      return {
        success: true,
        data: enhancedData,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
      };
    }
  }
}
