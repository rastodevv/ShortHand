# My instructions

The requirements and working rules I set for Shorthand on 9 December 2026, rewritten from my message. Where this file and an older document disagree, this file wins. The phased plan is in `PLAN.md`; the system design is in `SPEC.md`.

---

## 1. Product behaviour

1. **Streaming.** Show the model's output token by token as it is generated (delta events), never a blank wait for the full response.
2. **Live task list.** After the user sends a request, show the list of steps the AI is working on, and tick each one off as it finishes. The steps may be fixed per scenario (single skill, workflow with existing skills, workflow with new skills).
3. **Usage limits per account.** Starting point: **1 skill per day** and **1 workflow every 3 days**. Failed requests don't count. Final numbers to be set after measuring cost per request.
4. **Our standards, shown publicly.** A page that presents:
   - the standards our skills are built to, with scores as percentages;
   - the research paper they are based on;
   - why our skills work well in other AI tools;
   - ready-made example skills, to be added later (for example, optimising token use in Claude).
5. **Saved copies.** Keep a copy of every generated skill and workflow:
   - in an admin view, so I can review them;
   - on the user's own "My skills / My workflows" page.
6. **Parallel work.** Use threads or background workers to spread long jobs across several lines of work.
7. **TTL-based fallback.** Every job and request has a time-to-live. Outdated requests expire instead of looping forever, and after a crash the system recovers in priority order.

## 2. Safety and protection

8. **Content moderation** with the OpenAI Moderation API (from the OpenAI library) on user input.
9. **A separate guard agent**, also on `gpt-6-luna` but on its own API key with its own system prompt and goal. It checks every user message and uploaded document for prompt injection and other violations before the main agent sees them. Requests it blocks count toward the quota.
10. More protection layers are expected; this list is a minimum.

## 3. Stack and hosting

11. **Database, auth and email:** Supabase. **Vector database:** Supabase's own (pgvector).
12. **Hosting:** Vercel.
13. **Backend:** Python, Django and FastAPI (both), LangChain, PyYAML and Pydantic.
    - **Main model:** OpenAI `gpt-6-luna`, chosen for price.
14. **Frontend:** HTML, CSS and JavaScript, possibly with a framework such as React or Angular.
15. **Local development:** a `.bat` file that starts the server on a free port with one double-click.

## 4. RAG and evaluation

16. **RAG** on Supabase's vector database.
17. **RAGAS evaluation** (https://docs.ragas.io/en/stable/getstarted/quickstart/), in its own file, measuring:
    - Context Precision
    - Context Recall
    - Answer Relevancy (called *Response Relevancy* in the current RAGAS docs)
    - Faithfulness

    For each metric show:
    - the score as a percentage;
    - one example of query → retrieved chunks → output, so it's clear what the answer was based on;
    - 3 examples.
18a. **Similarity to Claude:** show, as a percentage, how close the skills made on my side are to the ones Claude uses by default or creates.
18b. **Target tools:** skills must work in every tool that supports the Agent Skills standard.
18. **Benchmark:** compare a workflow made by our system with one we write by hand in a later chat, or with a well-known open-source workflow.

## 5. Frontend design process

19. **Skills to use:** `/frontend-ui-dark-ts`, `/frontend-design:frontend-design`, `/frontend-mobile-security-xss-scan`, `/frontend-developer`, `/unslop:unslop`.
20. **No blind building.** Decide the design and gather references first, using the method from the YouTube video practised in the Ezz project (copied here at first, removed once the design was settled).
21. **References I like:**
    - https://under10archive.com (via https://www.siteinspire.com/website/13662-under10archive): **most liked**
    - https://artemiilebedev.com/: **really liked**
    - https://www.siteinspire.com/website/13663-collective-gallery
    - https://www.siteinspire.com/website/13648-bocstudio
    - https://www.siteinspire.com/website/13647-cactus-digitale
    - https://www.siteinspire.com/website/13646-core-a-studios
    - https://www.siteinspire.com/website/13643-town
    - https://www.siteinspire.com/website/13590-seunghyuk-kim
22. **Font:** one distinctive typeface chosen from https://www.siteinspire.com/fonts (choice recorded in `DESIGN.md`).

## 6. How code is written

23. Write only the code that was asked for.
24. Prefer short, simple code that is easy to read and understand over clever or complex code.
25. Keep code clean and commented. Split each file into sections headed like this:

    ```python
    # -------- Validation: check a SKILL.md header --------
    ```

26. **Modular layout:** main packages live under an `api/` folder.
27. Follow **DRY** and **PEP 8**.
28. **Tests:** unit tests and adversarial tests (for example, prompt-injection attempts and malformed files). Use npm for frontend tests where possible; Python code is tested with pytest.

## 6b. Budget and testing

- **AI spending cap: $8 in total.** I can't offer more.
- Always prefer tests that don't make real model requests: use mocked model responses and saved fixtures.
- Before any run that does call a model (evals, RAGAS), estimate its cost and ask first.

## 7. Planning and records

29. Work in **phases**, one at a time, in the order set in `PLAN.md`.
30. Keep `LINKEDIN_NOTES.md` (private, git-ignored) updated with what I can honestly say in a LinkedIn post: only work I did, decided or directed myself, not things the AI did without my lead.
31. **Reminder:** add the new skills from this project to my CV and portfolio:
    - RAG
    - RAG evaluation with RAGAS (Context Precision, Context Recall, Answer Relevancy, Faithfulness)
    - LLM evaluation (with-skill vs baseline benchmarks)
    - Agent Skills / SKILL.md authoring
    - prompt-injection defence
    - LangChain tool-calling agents

## 8. Confirmed from earlier

32. Users can **mix** per step: some skills they already have, some the AI creates.
33. **Pasted SKILL.md files are untrusted input:** the agent reads them as data, never as instructions.
34. When the plan has only one step, the agent **recommends** "Single skill"; the user still chooses.
