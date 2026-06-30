import { GoogleGenAI, Type } from "@google/genai";
import { Task, Goal, Habit } from "./db.js";

// Lazy initialize Gemini client to avoid startup crash if API key is missing
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Configure it under Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

/**
 * Robust retry & model fallback wrapper for Gemini API requests.
 * If gemini-3.5-flash is experiencing high demand (503 / overload), 
 * it automatically switches to gemini-3.1-flash-lite immediately.
 */
async function generateContentWithFallback(
  client: GoogleGenAI,
  config: Parameters<typeof client.models.generateContent>[0]
): Promise<any> {
  const originalModel = config.model || "gemini-3.5-flash";
  const modelsToTry = [
    originalModel,
    "gemini-3.1-flash-lite"
  ];

  let lastError: any = null;
  for (const modelName of modelsToTry) {
    let attempt = 0;
    const maxRetries = 2;
    let delayMs = 1500;

    while (attempt < maxRetries) {
      try {
        console.log(`[Gemini API] Querying model: ${modelName} (attempt ${attempt + 1}/${maxRetries})`);
        return await client.models.generateContent({
          ...config,
          model: modelName,
        });
      } catch (err: any) {
        attempt++;
        lastError = err;
        
        const errStr = String(err);
        const is503 = err?.status === 503 || err?.code === 503 || errStr.includes("503") || errStr.includes("UNAVAILABLE");
        const is429 = err?.status === 429 || err?.code === 429 || errStr.includes("429") || errStr.includes("RESOURCE_EXHAUSTED");
        const isOverloaded = errStr.includes("overloaded") || errStr.includes("high demand") || errStr.includes("spikes in demand");

        if ((is503 || is429 || isOverloaded) && attempt < maxRetries) {
          console.log(`[Gemini API] Model ${modelName} is busy (attempt ${attempt}/${maxRetries}). Retrying in ${delayMs}ms...`);
          await new Promise(resolve => setTimeout(resolve, delayMs));
          delayMs *= 2;
          continue;
        }

        // If it's a 503 or overload, try the next fallback model immediately rather than continuing retries
        if (is503 || isOverloaded) {
          console.log(`[Gemini API] Model ${modelName} is heavily loaded. Switching to next fallback model...`);
          break;
        }

        // For other errors (e.g. invalid config, authentication), rethrow immediately
        throw err;
      }
    }
  }
  throw lastError;
}

/**
 * AI ranks a list of tasks based on deadline urgency, importance, duration, and today's date.
 */
export async function aiRankTasks(
  tasks: Task[],
  goals: Goal[],
  currentDateStr: string
): Promise<{ taskId: string; rank: number; recommendation: string }[]> {
  try {
    const client = getGeminiClient();
    
    // Format context for prompt
    const tasksCtx = tasks.map(t => ({
      id: t.id,
      title: t.title,
      deadline: t.deadline,
      duration: `${t.duration} mins`,
      importance: t.importance,
      category: t.category,
      status: t.status,
      subtasksCompleted: t.subtasks.filter(s => s.completed).length,
      subtasksTotal: t.subtasks.length
    }));

    const goalsCtx = goals.map(g => ({
      title: g.title,
      targetDate: g.targetDate,
      status: g.status
    }));

    const prompt = `
You are a highly efficient productivity coach or planner.
Current Date: ${currentDateStr}.

Given the following list of pending tasks and goals, prioritize and rank the tasks from 1 (crucial/highest) to N (lowest).
When ranking, use these rules:
1. Overdue tasks (deadline before ${currentDateStr} and status NOT completed) must be marked as extremely high priority (rank 1 or 2).
2. Tasks due today are critical.
3. Align prioritization with high-importance tasks and the active life goals.
4. Provide a small, motivating 1-sentence explanation of "why" for each recommendation.

Pending Tasks:
${JSON.stringify(tasksCtx, null, 2)}

Active Goals:
${JSON.stringify(goalsCtx, null, 2)}
`;

    const response = await generateContentWithFallback(client, {
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            rankings: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  taskId: { type: Type.STRING },
                  rank: { type: Type.INTEGER, description: "Rank index starting at 1" },
                  recommendation: { type: Type.STRING, description: "Motivation/explanation sentence" }
                },
                required: ["taskId", "rank", "recommendation"]
              }
            }
          },
          required: ["rankings"]
        }
      }
    });

    if (!response.text) {
      throw new Error("No response from AI ranker");
    }

    const data = JSON.parse(response.text.trim());
    return data.rankings || [];
  } catch (error) {
    console.error("AI Rank Tasks Error:", error);
    return [];
  }
}

/**
 * AI breaks a large task into smaller actionable steps.
 */
export async function aiBreakTask(taskTitle: string, category: string): Promise<string[]> {
  try {
    const client = getGeminiClient();
    const prompt = `
You are an expert project manager. Break down the task titled "${taskTitle}" (Category: ${category}) into 4-6 small, highly actionable, realistic steps.
Ensure each step is discrete, bite-sized, and describes a direct actions. Keep titles brief (under 8 words per step).

Return the steps as a JSON list of strings.
`;

    const response = await generateContentWithFallback(client, {
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING
          }
        }
      }
    });

    if (!response.text) return [];
    return JSON.parse(response.text.trim());
  } catch (err) {
    console.error("AI Break Task Error:", err);
    return [
      "Identify immediate start requirements",
      "Setup main work environment",
      "Draft first core iteration/component",
      "Perform quality self-review",
      "Polish design and assemble final piece"
    ]; // realistic fail-safes
  }
}

/**
 * AI generates a full daily schedule based on available tasks, goals, habits, work hour limits.
 */
export interface AIScheduleItem {
  time: string;
  taskTitle: string;
  duration: number;
  category: string;
}

export interface AIRankedTask {
  taskId: string;
  title: string;
  rank: number;
  urgencyReason: string;
}

export interface AIPictureResponse {
  schedule: AIScheduleItem[];
  riskLevel: string;
  riskAnalysis: string;
  nextAction: string;
  rankedTasks: AIRankedTask[];
}

export async function aiGenerateSchedule(
  tasks: Task[],
  habits: Habit[],
  currentDateStr: string,
  workHoursStart: string = "09:00",
  workHoursEnd: string = "17:00",
  calendarEvents: any[] = []
): Promise<AIPictureResponse> {
  try {
    const client = getGeminiClient();

    const tasksCtx = tasks
      .filter(t => t.status !== "completed")
      .map(t => ({ id: t.id, title: t.title, deadline: t.deadline, duration: t.duration, importance: t.importance, category: t.category }));

    const habitsCtx = habits.map(h => ({ name: h.name, frequency: h.frequency }));

    // Clean up calendar events data passed to prompt
    const calendarCtx = calendarEvents.map(e => ({
      summary: e.summary,
      start: e.start?.dateTime || e.start?.date || "",
      end: e.end?.dateTime || e.end?.date || ""
    }));

    const prompt = `
You are an expert AI calendar assistant and high-performance productivity planner.
Craft an optimized, comprehensive daily plan for today: ${currentDateStr}.
The work hours are strictly from ${workHoursStart} to ${workHoursEnd}.

We have these pending prioritized tasks:
${JSON.stringify(tasksCtx, null, 2)}

And these active routines/habits that should be scheduled if appropriate (e.g. at the start or mid-day as a quick 15m block):
${JSON.stringify(habitsCtx, null, 2)}

PRE-EXISTING APPOINTMENTS / BUSY BLOCKS FROM THE GOOGLE CALENDAR:
${JSON.stringify(calendarCtx, null, 2)}

Your goals:
1. Generate a chronologically ordered daily schedule under "schedule" containing active work blocks and habits between ${workHoursStart} and ${workHoursEnd}.
   - CRITICAL: NEVER schedule tasks or routine habits in a way that overlaps with the pre-existing appointments / busy blocks listed above. Treat those windows as strictly reserved. Schedule your recommendations in open intervals.
   - Don't double book. Ensure appropriate brief transition breaks if possible.
   - Map categories cleanly ("Work", "Health", "Personal", "Routine", "Break").
2. Perform a Risk Assessment under "riskLevel" (can be "Low", "Medium", "High") and provide a 1-sentence analytical justification under "riskAnalysis" explaining why that level was selected (e.g., checking if there are overdue tasks, too many high importance tasks, or congested calendars).
3. Identify a single, highly actionable, immediate recommended physical "nextAction" the user should do first (e.g., "Submit the launch slides" or "Review overdue task XYZ").
4. Rank all the active pending tasks chronologically/urgency-wise under "rankedTasks". Assign each active task a "rank" starting from 1 to N, and provide a 1-sentence explanation of why that rank was assigned under "urgencyReason". Only include tasks that are currently active in the provided list.

Ensure the returned JSON structure matches the required response schema perfectly.
`;

    const response = await generateContentWithFallback(client, {
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskLevel: { type: Type.STRING, description: "Risk level of missing deadlines: Low, Medium, or High" },
            riskAnalysis: { type: Type.STRING, description: "Justification explaining the selected risk level" },
            nextAction: { type: Type.STRING, description: "Specific immediate action recommended to start with" },
            rankedTasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  taskId: { type: Type.STRING, description: "The task ID" },
                  title: { type: Type.STRING, description: "The task title" },
                  rank: { type: Type.INTEGER, description: "Numeric rank starting at 1" },
                  urgencyReason: { type: Type.STRING, description: "Analytical reason for this rank" }
                },
                required: ["taskId", "title", "rank", "urgencyReason"]
              }
            },
            schedule: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.STRING, description: "HH:MM start time (24h format)" },
                  taskTitle: { type: Type.STRING, description: "Name of the task/activity/meal/break" },
                  duration: { type: Type.INTEGER, description: "Duration in minutes" },
                  category: { type: Type.STRING, description: "Work, Personal, Routine, Health, Break" }
                },
                required: ["time", "taskTitle", "duration", "category"]
              }
            }
          },
          required: ["riskLevel", "riskAnalysis", "nextAction", "rankedTasks", "schedule"]
        }
      }
    });

    if (!response.text) {
      throw new Error("No response content from AI Scheduler");
    }

    const parsed = JSON.parse(response.text.trim());
    return {
      schedule: parsed.schedule || [],
      riskLevel: parsed.riskLevel || "Low",
      riskAnalysis: parsed.riskAnalysis || "Your schedule is well balanced with no immediate risks.",
      nextAction: parsed.nextAction || "Review tasks for today.",
      rankedTasks: parsed.rankedTasks || []
    };
  } catch (err) {
    console.error("AI Generate Schedule Error:", err);
    return {
      riskLevel: "Medium",
      riskAnalysis: "Fallback plan active. Some tasks have pending deadlines soon.",
      nextAction: "Review immediate priority tasks and start working on the overdue tasks.",
      rankedTasks: tasks.map((t, idx) => ({
        taskId: t.id,
        title: t.title,
        rank: idx + 1,
        urgencyReason: t.aiRecommendation || "Preserved from prior sync."
      })),
      schedule: [
        { time: "09:00", taskTitle: "Morning Focus & Inbox Review", duration: 30, category: "Work" },
        { time: "09:30", taskTitle: "Work on Urgent Tasks", duration: 90, category: "Work" },
        { time: "11:00", taskTitle: "Routine Habits Block", duration: 15, category: "Routine" },
        { time: "13:30", taskTitle: "Main Project Focus Blocks", duration: 120, category: "Work" },
        { time: "16:00", taskTitle: "Daily Retrospective & Sync", duration: 45, category: "Personal" }
      ]
    };
  }
}

/**
 * Handle fully conversational Productivity Companion chat assistant
 */
export async function aiChatAssistant(
  userQuery: string,
  chatHistory: { role: "user" | "model"; text: string }[],
  tasks: Task[],
  goals: Goal[],
  habits: Habit[],
  calendarEvents: any[],
  currentDateStr: string
): Promise<string> {
  try {
    const client = getGeminiClient();

    const tasksSummary = tasks.map(t => `- [${t.status.toUpperCase()}] ${t.title} | Deadline: ${t.deadline} | Importance: ${t.importance.toUpperCase()} | Category: ${t.category}`);
    const goalsSummary = goals.map(g => `- [${g.status.toUpperCase()}] ${g.title} | Due: ${g.targetDate}`);
    const habitsSummary = habits.map(h => `- ${h.name} | Frequency: ${h.frequency} | Streak: ${h.streak}`);
    const calendarSummary = calendarEvents.map(e => `- ID: ${e.id} | "${e.summary}" starting at ${e.start?.dateTime || e.start?.date || ""}`);

    const systemInstruction = `
You are "Aura", an empathetic, exceptionally organized AI Productivity Companion who helps people conquer deadlines, control workloads, and achieve goals.
You are talking to the user about their exact current workflow profile.

Below is the user's LIVE productivity index context. Use it directly to deliver hyper-personalized guidance:
*** LIVE CONTEXT USER DOSSIER ***
PENDING AND COMPLETED TASKS:
${tasksSummary.join("\n")}

ACTIVE GOALS:
${goalsSummary.join("\n")}

DAILY/WEEKLY HABITS:
${habitsSummary.join("\n")}

TODAY'S CALENDAR SLOTS (Date: ${currentDateStr}):
${calendarSummary.join("\n")}
********************************

GUIDELINES FOR CONVERSING:
- Be clear, direct, and motivational. Use clean formatting, bullets, and short paragraphs. Avoid self-praise or sales language.
- Address questions like "What should I work on next?" with precise insights (e.g. recommend task names, deadlines, context).
- Address questions like "What am I at risk of missing?" by auditing deadlines (find tasks overdue or due today/tomorrow).
- Address requests like "Plan my day" by walking them through an optimization structure (suggesting habit times, work slots).
- Address requests like "Break this task down" by laying out step-by-step guides.
- If the user asks about scheduling, reminder, or calendar integrations, remind them that they can preview and configure Google Calendar hooks. Remind them that Aura WILL NEVER autonomously edit or change events or send messages without explicit button actions or approvals.

- WRITING, EDITING, OR DELETING CALENDAR EVENTS:
  Aura requires explicit user action to write to the calendar. If the user explicitly asks you to schedule/create, edit/reschedule, or delete a calendar event:
  1. Explain that you have prepared this calendar action for them but it requires their explicit confirmation.
  2. You MUST append a precise, parsed tag at the very end of your response text (including the square brackets) so the frontend can display an interactive confirmation safeguard card.
  
  Format for CREATE action:
  [PROPOSED_CALENDAR_ACTION: CREATE | summary: <title> | description: <desc> | startDateTime: <YYYY-MM-DDTHH:MM:SS> | endDateTime: <YYYY-MM-DDTHH:MM:SS>]
  (If the user specifies a time but no date, use the active date: ${currentDateStr}. Default duration is 1 hour if not specified.)
  
  Format for EDIT action:
  [PROPOSED_CALENDAR_ACTION: EDIT | eventId: <id_of_event_to_edit> | summary: <new_title> | description: <new_desc> | startDateTime: <YYYY-MM-DDTHH:MM:SS> | endDateTime: <YYYY-MM-DDTHH:MM:SS>]
  (Find the correct event ID from TODAY'S CALENDAR SLOTS list above. If you can't find it, ask the user or use a realistic placeholder.)

  Format for DELETE action:
  [PROPOSED_CALENDAR_ACTION: DELETE | eventId: <id_of_event_to_delete> | summary: <title_of_event>]
  (Identify the correct event ID from the list. E.g. sample-1, sample-2, etc.)

  Only output one tag per user request when appropriate. If they ask to create, edit, or delete, you must output the tag!
`;

    // Construct a strictly alternating sequence starting with "user" and ending with "user".
    const groups: { role: "user" | "model"; texts: string[] }[] = [];
    for (const h of chatHistory) {
      if (!h.text || !h.text.trim()) continue;
      const role = h.role === "user" ? "user" : "model";
      if (groups.length > 0 && groups[groups.length - 1].role === role) {
        groups[groups.length - 1].texts.push(h.text);
      } else {
        groups.push({ role, texts: [h.text] });
      }
    }

    // Append current user query
    if (groups.length > 0 && groups[groups.length - 1].role === "user") {
      groups[groups.length - 1].texts.push(userQuery);
    } else {
      groups.push({ role: "user", texts: [userQuery] });
    }

    // Map to contents structure
    const contents: any[] = [];
    let expectedRole: "user" | "model" = "user";
    for (const group of groups) {
      if (group.role === expectedRole) {
        contents.push({
          role: expectedRole,
          parts: [{ text: group.texts.join("\n\n") }]
        });
        expectedRole = expectedRole === "user" ? "model" : "user";
      } else {
        // If the first message in the database history is somehow a model response, skip it
        // so that the first message is guaranteed to be a user message.
        if (contents.length > 0) {
          // If out of order (which shouldn't happen due to grouping), append to last
          contents[contents.length - 1].parts[0].text += "\n\n" + group.texts.join("\n\n");
        }
      }
    }

    const response = await generateContentWithFallback(client, {
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
      }
    });
    return response.text || "I apologize, I could not synthesize a precise answer right now. Please try again.";
  } catch (err: any) {
    console.error("AI Chat Assistant Error:", err);
    return `Hi! I experienced a connection issue talking to my neural database. Please make sure your GEMINI_API_KEY is correctly configured: ${err.message}`;
  }
}

/**
 * AI Speech Generation / Text-to-Speech (TTS)
 */
export async function aiGenerateTTS(
  text: string,
  voiceName: string = "Kore"
): Promise<string | null> {
  try {
    const client = getGeminiClient();
    const cleanText = text
      .replace(/\[PROPOSED_CALENDAR_ACTION:[^\]]+\]/g, "") // remove action tags
      .replace(/[*_`#\-]/g, "") // strip markdown symbols for clean speech
      .trim();

    if (!cleanText) return null;

    const response = await client.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Say naturally: ${cleanText}` }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (err) {
    console.error("AI TTS Error:", err);
    return null;
  }
}

/**
 * AI SMART Goal Refiner & Action Plan Generator
 */
export async function aiRefineGoal(goalTitle: string): Promise<{
  smartRefinement: string;
  recommendedTasks: { title: string; duration: number; category: string; importance: "high" | "medium" | "low" }[];
  recommendedHabits: { name: string; frequency: "daily" | "weekly" }[];
}> {
  try {
    const client = getGeminiClient();
    const prompt = `
You are a master life coach and professional business strategist.
The user wants to accomplish this high-level life objective/goal: "${goalTitle}".

Analyze this goal and:
1. Formulate a specific, measurable, achievable, relevant, and time-bound (S.M.A.R.T.) refined statement of this goal (max 2-3 sentences).
2. Recommend exactly 3 direct, actionable tasks to put in their backlog to help them start immediately. Each task needs:
   - title (brief and action-oriented)
   - duration (expected minutes, e.g. 45, 60, 90, 120)
   - category (Work, Personal, Health, Routine, or Break)
   - importance (high, medium, or low)
3. Recommend exactly 2 regular habits or routines to build consistent momentum. Each habit needs:
   - name (brief, e.g. "Morning journal", "Code 1 hour")
   - frequency (daily or weekly)

Format the response strictly to match the provided JSON response schema.
`;

    const response = await generateContentWithFallback(client, {
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            smartRefinement: { type: Type.STRING, description: "Elegant S.M.A.R.T version of the goal" },
            recommendedTasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  duration: { type: Type.INTEGER },
                  category: { type: Type.STRING },
                  importance: { type: Type.STRING }
                },
                required: ["title", "duration", "category", "importance"]
              }
            },
            recommendedHabits: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  frequency: { type: Type.STRING }
                },
                required: ["name", "frequency"]
              }
            }
          },
          required: ["smartRefinement", "recommendedTasks", "recommendedHabits"]
        }
      }
    });

    if (!response.text) {
      throw new Error("No response from goal refiner");
    }

    const data = JSON.parse(response.text.trim());
    return {
      smartRefinement: data.smartRefinement || "",
      recommendedTasks: data.recommendedTasks || [],
      recommendedHabits: data.recommendedHabits || []
    };
  } catch (err) {
    console.error("AI Refine Goal Error:", err);
    return {
      smartRefinement: `Successfully commit to: "${goalTitle}" by defining micro-steps and establishing regular check-ins.`,
      recommendedTasks: [
        { title: `Define first milestone for: ${goalTitle}`, duration: 45, category: "Work", importance: "high" },
        { title: `Research resource requirements`, duration: 60, category: "Work", importance: "medium" },
        { title: `Schedule weekly calendar checkpoint`, duration: 30, category: "Personal", importance: "low" }
      ],
      recommendedHabits: [
        { name: `Daily focus session for ${goalTitle.substring(0, 15)}`, frequency: "daily" },
        { name: `Weekly review of ${goalTitle.substring(0, 15)}`, frequency: "weekly" }
      ]
    };
  }
}

