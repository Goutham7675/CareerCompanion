"use client";

import React, { useState } from "react";
import { Sparkles, FileText, List, CheckCircle, PenTool, LayoutTemplate } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ResumeData } from "@/lib/gemini-service";

interface Props {
  data: ResumeData;
}

export function AIImprovements({ data }: Props) {
  const improvements = data.ai_improvements;
  const [activeTab, setActiveTab] = useState<"summary" | "bullets" | "grammar" | "skills">("summary");

  if (!improvements) return null;

  const tabs = [
    { id: "summary", label: "Enhanced Summary", icon: <FileText className="w-4 h-4" />, count: improvements.enhanced_summary ? 1 : 0 },
    { id: "bullets", label: "Improved Bullets", icon: <List className="w-4 h-4" />, count: improvements.improved_bullet_points?.length || 0 },
    { id: "grammar", label: "Grammar & Style", icon: <PenTool className="w-4 h-4" />, count: improvements.grammar_fixes?.length || 0 },
    { id: "skills", label: "Organized Skills", icon: <LayoutTemplate className="w-4 h-4" />, count: improvements.organized_skills?.length || 0 },
  ];

  return (
    <Card className="bg-white/60 dark:bg-gray-900/20 backdrop-blur-xl border border-gray-200 dark:border-gray-700/30 shadow-2xl mb-8">
      <CardHeader>
        <CardTitle className="text-xl font-bold text-gray-900 dark:text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-purple-400" />
            AI Improvements Ready
          </div>
          {data.potential_score_increase && (
            <Badge className="bg-green-900/50 text-green-700 dark:text-green-300 border-green-700/50 px-3 py-1">
              +{data.potential_score_increase} Points Available
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-300 dark:border-gray-700/50 pb-4">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as "summary" | "bullets" | "grammar" | "skills")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.id 
                ? "bg-purple-600/20 text-purple-700 dark:text-purple-300 border border-purple-500/50" 
                : "bg-gray-50 dark:bg-gray-800/40 text-gray-600 dark:text-gray-400 border border-transparent hover:bg-gray-200 dark:bg-gray-800 hover:text-gray-700 dark:text-gray-300"
              }`}
            >
              {tab.icon}
              {tab.label}
              {tab.count > 0 && (
                <span className="bg-gray-100 dark:bg-gray-900/50 text-xs py-0.5 px-2 rounded-full ml-1">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="animate-in fade-in duration-300">
          
          {/* Summary Tab */}
          {activeTab === "summary" && improvements.enhanced_summary && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white/70 dark:bg-gray-800/30 border border-gray-300 dark:border-gray-700/50 rounded-xl p-5">
                  <h4 className="text-sm font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-3">Original</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 italic leading-relaxed">
                    &quot;{improvements.enhanced_summary.original}&quot;
                  </p>
                </div>
                <div className="bg-purple-50 dark:bg-purple-900/10 border border-purple-200 dark:border-purple-700/30 rounded-xl p-5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
                  <h4 className="text-sm font-bold text-purple-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" /> AI Enhanced
                  </h4>
                  <p className="text-sm text-gray-900 dark:text-white leading-relaxed">
                    {improvements.enhanced_summary.rewrite}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Bullets Tab */}
          {activeTab === "bullets" && improvements.improved_bullet_points && (
             <div className="space-y-6">
                {improvements.improved_bullet_points.map((bullet, idx) => (
                  <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div className="bg-white/70 dark:bg-gray-800/30 border border-gray-300 dark:border-gray-700/50 rounded-xl p-4">
                        <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Original</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{bullet.original}</p>
                     </div>
                     <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-700/30 rounded-xl p-4">
                        <h4 className="text-xs font-semibold text-blue-400 uppercase mb-2 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Improved
                        </h4>
                        <p className="text-sm text-gray-900 dark:text-white">{bullet.rewrite}</p>
                     </div>
                  </div>
                ))}
                {improvements.improved_bullet_points.length === 0 && (
                  <p className="text-center text-gray-600 dark:text-gray-400 py-8">No bullet point improvements generated or necessary.</p>
                )}
             </div>
          )}

          {/* Grammar Tab */}
          {activeTab === "grammar" && improvements.grammar_fixes && (
             <div className="space-y-6">
                {improvements.grammar_fixes.map((fix, idx) => (
                  <div key={idx} className="bg-gray-50 dark:bg-gray-800/40 border border-gray-300 dark:border-gray-700/50 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <Badge variant="outline" className="bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-700/30">
                        {fix.issue} issue
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                       <div className="bg-gray-100 dark:bg-gray-900/50 rounded-lg p-3 text-sm text-gray-600 dark:text-gray-400 line-through decoration-red-500/50">
                          {fix.original}
                       </div>
                       <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 text-sm text-green-100 border border-green-200 dark:border-green-700/30">
                          {fix.rewrite}
                       </div>
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-400 bg-black/20 p-3 rounded-lg border border-gray-200 dark:border-gray-800">
                      <strong className="text-gray-700 dark:text-gray-300">Explanation: </strong> {fix.explanation}
                    </div>
                  </div>
                ))}
                {improvements.grammar_fixes.length === 0 && (
                  <p className="text-center text-gray-600 dark:text-gray-400 py-8">No grammar issues found!</p>
                )}
             </div>
          )}

          {/* Skills Tab */}
          {activeTab === "skills" && improvements.organized_skills && (
             <div className="space-y-6">
               <div className="bg-purple-100 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-700/30 rounded-xl p-4 flex items-start gap-3">
                  <div className="bg-purple-500/20 p-2 rounded-lg text-purple-700 dark:text-purple-300 mt-1">
                    <LayoutTemplate className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-purple-700 dark:text-purple-300 font-semibold mb-1">Pro tip</h4>
                    <p className="text-sm text-purple-200/70">Use these categorized skills in your resume&apos;s skills section for much better ATS parsing and readability.</p>
                  </div>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {improvements.organized_skills.map((category, idx) => (
                    <div key={idx} className="bg-white/70 dark:bg-gray-800/30 border border-gray-300 dark:border-gray-700/50 rounded-xl p-4">
                      <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-4 border-b border-gray-300 dark:border-gray-700/50 pb-2">
                        {category.category}
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {category.skills.map((skill, sIdx) => (
                           <span key={sIdx} className="px-2 py-1 bg-gray-100 dark:bg-gray-900/60 text-gray-700 dark:text-gray-300 text-xs rounded-md border border-gray-300 dark:border-gray-700/50">
                             {skill}
                           </span>
                        ))}
                      </div>
                    </div>
                 ))}
               </div>
             </div>
          )}

        </div>
      </CardContent>
    </Card>
  );
}
