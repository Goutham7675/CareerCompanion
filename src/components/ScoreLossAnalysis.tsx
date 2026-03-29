"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, AlertTriangle, Info, Zap } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ResumeData } from "@/lib/gemini-service";

interface Props {
  data: ResumeData;
}

export function ScoreLossAnalysis({ data }: Props) {
  const analysis = data.score_loss_analysis;
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (!analysis || analysis.length === 0) return null;

  const totalPointsLost = analysis.reduce((acc, curr) => acc + curr.points_lost, 0);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "HIGH":
      case "Critical":
        return "bg-red-900/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-700/30";
      case "MEDIUM":
        return "bg-orange-900/50 text-orange-300 border-orange-700/30";
      case "LOW":
        return "bg-blue-900/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700/30";
      default:
        return "bg-gray-700/50 text-gray-700 dark:text-gray-300 border-gray-600/30";
    }
  };

  return (
    <Card className="bg-white/60 dark:bg-gray-900/20 backdrop-blur-xl border border-gray-200 dark:border-gray-700/30 shadow-2xl mb-8">
      <CardHeader>
        <CardTitle className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <AlertTriangle className="h-6 w-6 text-red-400" />
          Score Loss Analysis
        </CardTitle>
        <p className="text-sm text-gray-600 dark:text-gray-400">Detailed breakdown of where your resume is losing points</p>
      </CardHeader>
      <CardContent>
        <div className="flex gap-6 mb-6">
          <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-300 dark:border-gray-700/50 text-center flex-1">
            <div className="text-3xl font-bold text-red-400">-{totalPointsLost.toFixed(1)}</div>
            <div className="text-xs text-gray-600 dark:text-gray-400 uppercase mt-1">Total Points Lost</div>
          </div>
          <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-300 dark:border-gray-700/50 flex-[3] flex flex-wrap gap-4 items-center justify-center">
             <div className="text-center">
               <span className="text-xl font-bold text-gray-900 dark:text-white">{analysis.length}</span>
               <div className="text-xs text-gray-600 dark:text-gray-400 uppercase mt-1">All Issues</div>
             </div>
             <div className="text-center">
               <span className="text-xl font-bold text-red-400">{analysis.filter(a => a.priority === "HIGH").length}</span>
               <div className="text-xs text-gray-600 dark:text-gray-400 uppercase mt-1">High Priority</div>
             </div>
             <div className="text-center">
               <span className="text-xl font-bold text-orange-400">{analysis.filter(a => a.priority === "MEDIUM").length}</span>
               <div className="text-xs text-gray-600 dark:text-gray-400 uppercase mt-1">Medium Priority</div>
             </div>
             <div className="text-center">
               <span className="text-xl font-bold text-blue-400">{analysis.filter(a => a.priority === "LOW").length}</span>
               <div className="text-xs text-gray-600 dark:text-gray-400 uppercase mt-1">Low Priority</div>
             </div>
          </div>
        </div>

        <div className="space-y-4">
          {analysis.map((item, index) => {
            const isExpanded = expandedIndex === index;
            return (
              <div key={index} className="bg-gray-50 dark:bg-gray-800/40 border border-gray-300 dark:border-gray-700/50 rounded-xl overflow-hidden">
                <div 
                  className="p-4 cursor-pointer hover:bg-gray-800/60 transition-colors flex items-center justify-between"
                  onClick={() => setExpandedIndex(isExpanded ? null : index)}
                >
                  <div className="flex items-center gap-4">
                    <Badge variant="outline" className={getPriorityColor(item.priority)}>
                      {item.priority}
                    </Badge>
                    <div className="font-semibold text-gray-900 dark:text-white text-lg">{item.category}</div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                       <div className="text-red-400 font-bold">-{item.points_lost.toFixed(1)} pts</div>
                       <div className="text-xs text-gray-600 dark:text-gray-400">{item.completeness_percentage}% Complete</div>
                    </div>
                    {isExpanded ? <ChevronUp className="h-5 w-5 text-gray-600 dark:text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-600 dark:text-gray-400" />}
                  </div>
                </div>
                
                {isExpanded && (
                  <div className="p-4 border-t border-gray-300 dark:border-gray-700/50 bg-white/70 dark:bg-gray-900/30">
                    <div className="mb-4 text-sm text-gray-700 dark:text-gray-300">
                      Score: {item.current_score}/{item.max_score} &bull; {item.points_lost.toFixed(1)} points recoverable
                    </div>
                    
                    {item.issues_detected && item.issues_detected.length > 0 && (
                      <div className="mb-4">
                        <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white mb-2">
                          <Info className="h-4 w-4 text-blue-400" /> Issues Detected
                        </h4>
                        <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300 space-y-1 ml-1">
                          {item.issues_detected.map((issue, idx) => (
                            <li key={idx}>{issue}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {item.action_steps && item.action_steps.length > 0 && (
                      <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-300 dark:border-gray-700/50">
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                          <Zap className="h-4 w-4 text-yellow-500" /> Action Steps to Recover Points
                        </h4>
                        <div className="space-y-3">
                          {item.action_steps.map((step, idx) => (
                            <div key={idx} className="flex gap-3 text-sm text-gray-700 dark:text-gray-300">
                              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-900/50 text-blue-700 dark:text-blue-300 border border-blue-700/50 text-xs shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <span>{step}</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-4 pt-4 border-t border-gray-300 dark:border-gray-700/50 flex justify-between items-center">
                           <div className="text-xs text-gray-600 dark:text-gray-400">Follow the action steps above to recover these points and improve your ATS score</div>
                           <div className="text-sm font-bold text-green-400">+{item.points_lost.toFixed(1)} points</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
