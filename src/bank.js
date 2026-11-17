/*
 * CSDM5ArcadeBank
 * Card data for the CSDM 5 Arcade training game.
 *
 * Every fact comes from the CSDM 5 White Paper (ServiceNow; Scott Lemm, Rob Koeten; 2025).
 * Page numbers are the numbers printed at the foot of the white paper's pages.
 *
 * Deck shapes
 *   sort : bins  = [{ k: key, t: label, h: optional hint }]
 *          items = [text, bin key, page ref, optional explanation, optional tag]
 *   match: pairs = [left text, right text, page ref]
 *   order: puzzles = [{ title, ref, note, steps: [in the correct order] }]
 *
 * A card's id is its position in the array, so append new cards at the end of a deck.
 * This object holds no logic and no secrets. It is plain data, written in ES5.
 */
var CSDM5ArcadeBank = {

    source: "CSDM 5 White Paper",

    decks: [

        /* ------------------------------------------------------------ SORT */

        {
            id: "domains", game: "sort", title: "Domain sort",
            blurb: "Send each entity, persona or product to the CSDM domain that owns it.",
            bins: [
                { k: "fd", t: "Foundation" },
                { k: "is", t: "Ideation & Strategy" },
                { k: "dp", t: "Design & Planning" },
                { k: "bi", t: "Build & Integration" },
                { k: "sd", t: "Service Delivery" },
                { k: "sc", t: "Service Consumption" },
                { k: "mp", t: "Manage Portfolios" }
            ],
            items: [
                ["Value Stream", "fd", "p. 14", "Value streams are Foundation data that the other domains reference."],
                ["Business Process", "fd", "pp. 14, 16", "Business Process is the one Foundation table that is also a CMDB table."],
                ["Contract", "fd", "p. 16"],
                ["Product Model", "fd", "p. 16", "Product models are Foundation data. CIs in other domains point to them through Model ID."],
                ["Product Feature", "fd", "p. 18"],
                ["Software Bill of Materials (SBOM)", "fd", "p. 18"],
                ["CMDB Group", "fd", "pp. 18-19", "CMDB Group is Foundation data. The Dynamic CI Group that uses it sits in Service Delivery."],
                ["Life Cycle Stage and Stage Status", "fd", "p. 19"],
                ["Common Data: company, department, location, user, group", "fd", "pp. 27-28"],
                ["Teams related list on CIs", "fd", "p. 29"],
                ["Knowledge Management", "fd", "p. 29"],
                ["Product Idea", "is", "p. 30"],
                ["Planning Item", "is", "p. 30"],
                ["Strategic Plan", "is", "p. 30"],
                ["Strategic Priority", "is", "p. 30"],
                ["Goal", "is", "p. 30"],
                ["Target", "is", "p. 30"],
                ["Business Capability", "dp", "p. 31"],
                ["Business Application", "dp", "p. 32", "A business application is the logical design of an application. Its deployed instances are application services, in Service Delivery."],
                ["Information Object", "dp", "p. 33"],
                ["SDLC Component", "bi", "p. 34"],
                ["DevOps Change data model", "bi", "p. 34"],
                ["AI System Digital Asset", "bi", "p. 35", "The deployable AI source and binaries feed the build pipelines. Once deployed, AI services are modelled in Service Delivery."],
                ["Application Service", "sd", "p. 38"],
                ["Service Instance", "sd", "p. 37"],
                ["Technology Management Service", "sd", "p. 42"],
                ["Technology Management Service Offering", "sd", "p. 42"],
                ["Dynamic CI Group", "sd", "p. 43"],
                ["API", "sd", "p. 41"],
                ["Application: discovered code running on a host", "sd", "p. 41", "The Application table holds discoverable instances. The application inventory belongs in Business Application, in Design & Planning."],
                ["AI Function", "sd", "p. 41"],
                ["AI Application", "sd", "p. 41"],
                ["Operational Technology (OT)", "sd", "p. 42"],
                ["Infrastructure CIs: hosts and networking", "sd", "p. 42"],
                ["Connection Service Instance", "sd", "p. 39"],
                ["Data Service Instance", "sd", "p. 39"],
                ["Facility Service Instance", "sd", "p. 40"],
                ["Business Service", "sc", "p. 45"],
                ["Business Service Offering", "sc", "p. 45"],
                ["Request Catalog", "sc", "p. 45"],
                ["Catalog Item", "sc", "p. 46"],
                ["Portfolio: a collection of services, products, projects or applications", "mp", "p. 46", "Portfolio and Service Portfolio are described under Manage Portfolio."],
                ["Data Steward", "fd", "p. 14", "", "Persona"],
                ["Contract Manager", "fd", "p. 14", "", "Persona"],
                ["Process Owner", "fd", "p. 14", "", "Persona"],
                ["Enterprise Architect", "dp", "p. 31", "", "Persona"],
                ["Application Owner", "dp", "p. 31", "", "Persona"],
                ["Service Instance Owner", "sd", "p. 36", "", "Persona"],
                ["Service Delivery Owner", "sd", "p. 36", "", "Persona"],
                ["Business Relationship Manager", "sc", "p. 45", "", "Persona"],
                ["Customer Service Manager", "sc", "p. 45", "", "Persona"],
                ["Strategic Portfolio Management", "is", "p. 8", "The Ideation & Strategy capabilities are part of Strategic Portfolio Management.", "Product"],
                ["Enterprise Architecture (formerly APM)", "dp", "pp. 8, 31", "", "Product"],
                ["DevOps", "bi", "pp. 8, 34", "", "Product"],
                ["Service Mapping and Discovery", "sd", "p. 36", "", "Product"],
                ["Service Portfolio Management", "sc", "pp. 9, 44", "", "Product"],
                ["Formerly called Manage Technical Services", "sd", "p. 36", "", "Clue"],
                ["The domain that is new in CSDM 5", "is", "pp. 6, 29", "", "Clue"],
                ["Its tables are referential data, not used in CMDB relationships", "fd", "p. 14", "", "Clue"],
                ["Spans parts of every other domain, so service owners see the whole picture", "mp", "pp. 10, 46", "", "Clue"],
                ["Where the value of a delivered service is measured", "sc", "p. 8", "", "Clue"]
            ]
        },

        {
            id: "cicheck", game: "sort", title: "CI check",
            blurb: "Operational CI, design-time CI, or not a CI at all?",
            bins: [
                { k: "op", t: "Operational CI", h: "Pick it on an incident, problem or change" },
                { k: "ds", t: "Design-time CI", h: "In the CMDB, but not a target for ITSM processes" },
                { k: "no", t: "Not a CI", h: "Referential data outside the CMDB classes" }
            ],
            items: [
                ["Business Service", "op", "p. 11"],
                ["Technology Management Service", "op", "p. 11"],
                ["Service Instance", "op", "p. 11"],
                ["Application Service", "op", "pp. 11, 53", "Often the CI chosen when a caller reports a problem with an enterprise application."],
                ["Business Service Offering", "op", "p. 45", "Service Consumption tables are operational, so they are selectable for incident, problem and change."],
                ["Technology Management Service Offering", "op", "p. 36", "Service Delivery tables are operational, so they are selected for incident, problem and change."],
                ["Application (discovered on a host)", "op", "pp. 36, 53", "A technical CI created and maintained by discovery."],
                ["Server or other host", "op", "p. 36"],
                ["Dynamic CI Group", "op", "p. 43", "You can select a Dynamic CI Group on a change, for example to patch a set of servers."],
                ["Business Application", "ds", "p. 53", "Not an operational CI. It should not be used in incident, problem or change."],
                ["Business Capability", "ds", "p. 31", "Design & Planning records are not direct targets of ITSM processes."],
                ["Information Object", "ds", "pp. 31, 33", "A configuration item at the conceptual tier, in Design & Planning."],
                ["SDLC Component", "ds", "pp. 34, 53", "A configuration item, but not operational. Keep it off incidents, problems and changes."],
                ["Contract", "no", "p. 16"],
                ["Product Model", "no", "p. 18", "CIs reference product models through Model ID, but the model tables are not CIs."],
                ["Hardware Model", "no", "p. 18", "A product model class is not a CMDB class."],
                ["CMDB Group", "no", "p. 19", "A CMDB Group is not a CI. The Dynamic CI Group that uses it is."],
                ["Company", "no", "p. 28"],
                ["Department", "no", "p. 28"],
                ["Location", "no", "p. 28"],
                ["User", "no", "p. 28"],
                ["Group (sys_user_group)", "no", "p. 28"],
                ["Business Unit", "no", "p. 28"],
                ["Service Portfolio", "no", "p. 47"],
                ["Request Catalog", "no", "p. 47"],
                ["Value Stream", "no", "p. 14", "Of the Foundation tables, only Business Process is in the CMDB."]
            ]
        },

        {
            id: "svctypes", game: "sort", title: "Three service types",
            blurb: "Which out-of-the-box service type does each clue describe?",
            bins: [
                { k: "bs", t: "Business Service" },
                { k: "tm", t: "Technology Management Service" },
                { k: "si", t: "Service Instance" }
            ],
            items: [
                ["Published to business users", "bs", "p. 11"],
                ["How the customer sees the service, not what IT calls it", "bs", "p. 11"],
                ["The most abstract service, at the highest value level in the CMDB", "bs", "p. 11"],
                ["Typically underpins one or more business capabilities", "bs", "p. 11"],
                ["cmdb_ci_service_business", "bs", "p. 11"],
                ["Also used for change approvals", "bs", "p. 11"],
                ["Often orderable by business users through a request catalog", "bs", "p. 45"],
                ["Provider focused", "tm", "p. 11", "It gives the provider's view of the technology supplied to the business."],
                ["Previously labeled Technical Service", "tm", "pp. 11, 42"],
                ["cmdb_ci_service_technical", "tm", "p. 11"],
                ["Manages the technologies layered under business and application services", "tm", "p. 11"],
                ["Its offerings carry the support group for incidents and the approval group for changes", "tm", "pp. 42-43"],
                ["Identifies the provider of the technology the business consumes", "tm", "p. 54"],
                ["cmdb_ci_service_auto", "si", "pp. 11, 37"],
                ["Previously documented as an Application Service", "si", "p. 11"],
                ["May be designated by environment: Development, Test, Production", "si", "p. 11"],
                ["May be designated by region or line of business", "si", "p. 11"],
                ["A logical representation of a deployed system or application stack", "si", "p. 38", "This is the Application Service, the original type of service instance."],
                ["Has Data, Connection, Network, Facility and Operational Process siblings", "si", "p. 12"],
                ["Can be created by manual mapping, Service Mapping, tags or a dynamic query", "si", "p. 11"]
            ]
        },

        {
            id: "stages", game: "sort", title: "Crawl, walk, run, fly",
            blurb: "Place each table or payoff in the adoption stage where the white paper introduces it.",
            bins: [
                { k: "fo", t: "Foundation" },
                { k: "cr", t: "Crawl" },
                { k: "wa", t: "Walk" },
                { k: "ru", t: "Run" },
                { k: "fl", t: "Fly" }
            ],
            items: [
                ["Company", "fo", "p. 51"],
                ["Business Unit", "fo", "p. 52"],
                ["Department", "fo", "p. 52"],
                ["Location", "fo", "p. 52"],
                ["Groups and Users", "fo", "p. 52"],
                ["CMDB Group", "fo", "p. 52"],
                ["Product Models", "fo", "p. 52"],
                ["Contracts", "fo", "p. 52"],
                ["Referential data in place before reporting needs it", "fo", "pp. 51-53", "", "Payoff"],
                ["Business Application", "cr", "p. 53"],
                ["Application Service", "cr", "p. 53"],
                ["Application (discoverable)", "cr", "pp. 53-54"],
                ["Server or host (discoverable)", "cr", "p. 54"],
                ["The minimum CMDB needed for incident, problem and change", "cr", "p. 54", "", "Payoff"],
                ["Application service records ready for Service Mapping entry points", "cr", "p. 54", "", "Payoff"],
                ["Technology Management Service", "wa", "p. 54"],
                ["Technology Management Service Offering", "wa", "p. 54"],
                ["Dynamic CI Group", "wa", "p. 54"],
                ["Support and approval groups flow from offerings down to CIs", "wa", "p. 55", "", "Payoff"],
                ["Business Service Portfolio", "ru", "p. 55"],
                ["Business Service", "ru", "p. 55"],
                ["Business Service Offering", "ru", "p. 55"],
                ["See which business services an incident or change impacts", "ru", "p. 56", "", "Payoff"],
                ["Groundwork for the service owner workspace", "ru", "p. 56", "", "Payoff"],
                ["Request Catalog", "fl", "p. 56"],
                ["Business Capability", "fl", "p. 56"],
                ["Information Object", "fl", "p. 56", "The white paper adds that your requirements may call for it sooner."],
                ["Rationalize business applications against business capabilities", "fl", "p. 56", "", "Payoff"]
            ]
        },

        {
            id: "rels", game: "sort", title: "Relationship types",
            blurb: "Parent on the left, child on the right. Pick the relationship Figure 16 prescribes.",
            bins: [
                { k: "du", t: "Depends on :: Used by" },
                { k: "co", t: "Contains :: Contained by" },
                { k: "us", t: "Uses :: Used by" },
                { k: "pr", t: "Provided by :: Provides" },
                { k: "ro", t: "Runs on :: Runs" },
                { k: "rf", t: "Reference field", h: "Not a CMDB relationship" },
                { k: "mm", t: "Many-to-many map" }
            ],
            items: [
                ["Application Service → Application", "du", "p. 48"],
                ["Application Service → another Application Service", "du", "p. 48"],
                ["Business Service Offering → Service Instance", "du", "p. 48"],
                ["Network Function → Network Function Application", "du", "p. 48"],
                ["Data Service Instance → another Service Instance", "du", "p. 48"],
                ["Business Application → SDLC Component", "co", "p. 48"],
                ["SDLC Component → Application Service", "co", "p. 48"],
                ["Technology Management Service Offering → Dynamic CI Group", "co", "p. 48"],
                ["Technology Management Service Offering → Service Instance", "co", "p. 48"],
                ["Business Application → Information Object", "us", "p. 48"],
                ["Business Application → Application Service", "us", "p. 48", "Figure 16 labels this Uses :: Used by. The text under the figure says the business application \"consumes\" the application service."],
                ["Business Capability → Business Application", "pr", "p. 48"],
                ["Business Capability → Business Service", "pr", "p. 48"],
                ["API → Application", "pr", "p. 48"],
                ["Connection Service Instance → Network Service Instance", "pr", "p. 48"],
                ["Application → Infrastructure CI", "ro", "p. 48"],
                ["Network Function Application → Infrastructure CI", "ro", "p. 48"],
                ["Business Service → Business Service Offering", "rf", "p. 48", "A reference, drawn as \"Published as\"."],
                ["Technology Management Service → its Offering", "rf", "p. 48", "A reference, drawn as \"Published as\"."],
                ["Business Service → Service Portfolio", "rf", "p. 48", "A reference, drawn as \"Is part of\"."],
                ["Business Application → Business Process", "rf", "pp. 33, 48", "A reference field on Business Application. CSDM 5 calls this single reference legacy."],
                ["Value Stream ↔ Business Capability", "mm", "pp. 15, 48", "Linked through the Value Stream to Capability mapping table."],
                ["Value Stream Stage ↔ Business Process", "mm", "pp. 15, 48", "Linked through the Value Stream Process mapping table."]
            ]
        },

        {
            id: "releases", game: "sort", title: "Release radar",
            blurb: "Match each change to the ServiceNow release the white paper names.",
            bins: [
                { k: "ki", t: "Kingston" },
                { k: "lo", t: "London" },
                { k: "ny", t: "New York" },
                { k: "pa", t: "Paris" },
                { k: "ro", t: "Rome" },
                { k: "xa", t: "Xanadu" },
                { k: "yo", t: "Yokohama" }
            ],
            items: [
                ["Business Capability and Business Application tables arrive in the CMDB", "ki", "p. 31"],
                ["Application Service table becomes available", "lo", "pp. 36, 39"],
                ["Information Object table arrives", "ny", "p. 31"],
                ["Service offerings become requestable through the Request Catalog", "ny", "pp. 43, 45"],
                ["Business Service Portfolio table arrives", "ny", "p. 45"],
                ["Business Application gains the platform app and platform host architecture types", "ny", "p. 32"],
                ["Life Cycle Stage and Stage Status appear on every CI", "pa", "p. 20"],
                ["Technical services get their own table, cmdb_ci_service_technical", "pa", "p. 42"],
                ["cmdb_ci_query_based_service is relabeled Dynamic CI Group", "pa", "p. 42"],
                ["Application services can be registered first and populated later", "pa", "p. 39"],
                ["Location gains Source ID, Location Type and Managed by Group", "ro", "p. 28"],
                ["A Service Portfolio can be referenced from a Technology Management Service", "ro", "p. 42"],
                ["Data Synchronization from offerings to CIs is introduced", "ro", "p. 43"],
                ["Product Instance 2.0 is introduced", "xa", "p. 19"],
                ["Technical Service is relabeled Technology Management Service", "yo", "p. 42"]
            ]
        },

        {
            id: "assetlife", game: "sort", title: "Asset life cycle",
            blurb: "Tangible assets: which life cycle stage owns each stage status? Statuses that appear in more than one stage are left out.",
            bins: [
                { k: "pu", t: "Purchase" },
                { k: "in", t: "Inventory" },
                { k: "de", t: "Deploy" },
                { k: "op", t: "Operational" },
                { k: "eo", t: "End of Operation" },
                { k: "mi", t: "Missing" },
                { k: "el", t: "End of Life" }
            ],
            items: [
                ["On Order", "pu", "p. 23", "Ordered from a vendor but not yet received."],
                ["Available", "in", "p. 23", "In stock and ready for deployment."],
                ["Pending Repair", "in", "p. 23", "In stock, but it needs repair before it is usable."],
                ["Legal Hold", "in", "p. 23", "Cannot be deployed because of legal or compliance restrictions."],
                ["Quarantine", "in", "p. 23", "Isolated because of a security risk, failure or non-compliance."],
                ["Pending Transfer", "de", "p. 23", "Scheduled for relocation to another facility or user."],
                ["Test", "de", "p. 23", "Built and ready for testing before operational use."],
                ["In Use", "op", "p. 23", "Deployed and working in a live environment. It is the default status for a discovered CI."],
                ["In Maintenance", "op", "p. 23", "Being serviced or repaired while still considered operational."],
                ["End of Support", "op", "p. 23", "Past vendor or internal support but still in use."],
                ["Pending Retirement", "op", "p. 23", "Still operational but marked for decommissioning."],
                ["Pending Evaluation", "eo", "p. 23", "Non-operational while its next stage and status are decided."],
                ["Pending Return", "eo", "p. 23", "Waiting to go back to the provider, ahead of RMA, vendor credit, buy-out or lease return."],
                ["Pending Resale", "eo", "p. 23", "Waiting to be sold to a third party."],
                ["Pending Donation", "eo", "p. 23", "Waiting to be donated."],
                ["On Hold", "eo", "p. 23", "Operational use is halted: suspended, blocked or paused."],
                ["Lost", "mi", "p. 24", "Missing and cannot be located."],
                ["Stolen", "mi", "p. 24", "Confirmed as stolen."],
                ["Disposed", "el", "p. 24", "Discarded following proper procedures."],
                ["Donated", "el", "p. 24", "Given to a non-profit, an employee or another entity."],
                ["RMA", "el", "p. 24", "Returned to the vendor for replacement or repair under warranty."],
                ["Sold", "el", "p. 24", "Sold as part of asset liquidation."],
                ["Vendor Credit", "el", "p. 24", "Returned to the vendor for credit instead of replacement."],
                ["Buy-out", "el", "p. 24", "A leased asset that was purchased instead of returned."],
                ["Lease Return", "el", "p. 24", "A leased asset returned to the vendor when the lease ended."]
            ]
        },

        {
            id: "models", game: "sort", title: "Product model family",
            blurb: "One of the ten base product model types, a child of System Component Model, or not a product model?",
            bins: [
                { k: "ba", t: "Base type", h: "One of the ten" },
                { k: "sy", t: "System Component child", h: "Extends System Component Model" },
                { k: "no", t: "Not a product model" }
            ],
            items: [
                ["Application Model", "ba", "p. 17", "The version-agnostic base type."],
                ["System Component Model", "ba", "pp. 17-18", "A version-specific base type with four children of its own."],
                ["Service Model", "ba", "p. 17"],
                ["Software Model", "ba", "p. 17", "For Software Asset Management entitlement use only."],
                ["Content Product Model", "ba", "p. 18"],
                ["Contract Model", "ba", "p. 18"],
                ["Facility Model", "ba", "p. 18"],
                ["Hardware Model", "ba", "p. 18"],
                ["Consumable Model", "ba", "p. 18"],
                ["Enterprise Good Model", "ba", "p. 18"],
                ["Software Component Model", "sy", "p. 17"],
                ["Service Offering Model", "sy", "p. 17"],
                ["Firmware Model", "sy", "p. 17"],
                ["AI System Product Model", "sy", "p. 17"],
                ["Business Application", "no", "pp. 32-33", "A CMDB class. It points to a product model through model_id."],
                ["Information Object", "no", "p. 33", "A CMDB class in Design & Planning."],
                ["SDLC Component", "no", "p. 34", "A CMDB class in Build & Integration."],
                ["Service Offering", "no", "p. 18", "A CI, which may reference a Service Offering Model."],
                ["Product Feature", "no", "p. 18", "It describes what a product model does. It is not a model class."],
                ["Application Service", "no", "p. 38", "A service instance in the CMDB."]
            ]
        },

        {
            id: "layers", game: "sort", title: "System model layers",
            blurb: "Place each entity or clue in its layer of the CSDM Digital System Model (Figure 5).",
            bins: [
                { k: "pr", t: "Business Process layer" },
                { k: "sv", t: "Service (logical) layer" },
                { k: "fn", t: "Functional layer" },
                { k: "in", t: "Infrastructure layer" }
            ],
            items: [
                ["Business Process", "pr", "p. 12"],
                ["Service Instance", "sv", "p. 12"],
                ["Service Offering", "sv", "p. 12"],
                ["Information Object", "sv", "p. 12", "Figure 5 draws Information Object in the Service (logical) layer."],
                ["Service and CI relationships", "sv", "p. 12"],
                ["Business Application", "fn", "p. 12", "Figure 5 draws Business Application in the Functional layer."],
                ["System Component Model", "fn", "p. 12"],
                ["Application CIs", "fn", "p. 12"],
                ["Hardware CIs", "in", "p. 12"],
                ["Facility hardware", "in", "p. 12"],
                ["Product Model", "in", "p. 12", "Figure 5 draws the general Product Model in the Infrastructure layer and the System Component Model in the Functional layer."],
                ["People and system automation that realize the value outcome", "pr", "p. 12", "", "Clue"],
                ["The heart of the CSDM service model", "sv", "p. 12", "", "Clue"],
                ["Represents the service dependency map", "sv", "p. 12", "", "Clue"],
                ["Technical capabilities delivered as part of a service instance", "fn", "p. 13", "", "Clue"],
                ["Applications, software-defined functions, data processing and persistence", "fn", "p. 13", "", "Clue"],
                ["Physical and virtual entities that host, run or contain the functional capabilities", "in", "p. 13", "", "Clue"]
            ]
        },

        {
            id: "rules", game: "sort", title: "True or false",
            blurb: "Rules and limits the white paper states. Call each one.",
            bins: [
                { k: "t", t: "True" },
                { k: "f", t: "False" }
            ],
            items: [
                ["CSDM cut the ways of classifying a service in the CMDB from 127 down to 3 service types.", "t", "p. 4"],
                ["CSDM is a product you license from ServiceNow.", "f", "p. 3", "CSDM is not a product or SKU. It is guidance for standardizing and modeling the CMDB."],
                ["CSDM ships with its own set of reports.", "f", "pp. 3, 13", "Asked what reporting comes with CSDM, the white paper answers: none."],
                ["The objects and core tables documented in CSDM ship out of the box, regardless of licensing.", "t", "p. 3", "Some elements may need a plugin or a free store app."],
                ["Foundation domain tables are used in CMDB relationships.", "f", "p. 14", "They are referential data, referenced from or to objects in the other domains."],
                ["Product model classes are the same thing as CMDB classes.", "f", "p. 18", "Product model tables are not CIs."],
                ["A CI points to its product model through the Model ID attribute.", "t", "p. 18"],
                ["A CMDB Group can combine saved Query Builder queries, encoded queries and manually added CIs.", "t", "pp. 18-19"],
                ["Life Cycle Stages and Stage Statuses can be edited to fit your organization.", "f", "p. 20", "They are not editable, which keeps them consistent across entities."],
                ["Enabling Product Instance 2.0 disables earlier synchronization between legacy CI statuses and the Life Cycle fields.", "t", "p. 20"],
                ["In Use is the default status when a CI is discovered.", "t", "pp. 23, 25"],
                ["Deleting a duplicate location that came from an integration fixes the duplicate.", "f", "p. 28", "The integration recreates it. Flag it as Duplicate and name a Primary location."],
                ["A business capability hierarchy cannot have more than six levels.", "t", "p. 32"],
                ["Only business capabilities with no children can be deleted.", "t", "p. 32"],
                ["You need Enterprise Architecture licensed before you can use the Business Application table.", "f", "p. 31", "Enterprise Architecture adds capability, but it is not required to use these CMDB tables."],
                ["In CSDM 5, the single Business Process reference on Business Application is the recommended way to link the two.", "f", "p. 33", "That one-to-one reference is now legacy. Use the options that allow one-to-many."],
                ["A Business Application is a good CI to select on an incident.", "f", "p. 53", "It is not an operational CI. Select the Application Service."],
                ["A Business Application is not version specific.", "t", "p. 53"],
                ["CSDM 5 provides a user interface for creating the new Service Instance types.", "f", "p. 38", "They are a data model only and need manual creation and upkeep."],
                ["The new Service Instance types take part in Event Impact Analysis.", "f", "p. 38"],
                ["An Application record (cmdb_ci_appl) is limited to a single host.", "t", "p. 41", "That keeps its identification unique during discovery."],
                ["Every Application maps one-to-one to an Application Service.", "f", "p. 41", "One installed application, such as a database instance, may support several application services."],
                ["The Application table is the place for your application inventory.", "f", "pp. 41, 53", "The inventory belongs in Business Application."],
                ["Populating the Application table by hand is recommended.", "f", "p. 53", "It is a technical CI created and maintained by discovery."],
                ["The Service Delivery Network is a table in the CMDB.", "f", "p. 40", "It is not an entity. It is the set of interconnected services."],
                ["Every operational Technology Management Service should have at least one offering.", "t", "p. 43"],
                ["A Dynamic CI Group can contain other groups.", "f", "p. 43", "It contains CIs only."],
                ["Through Dynamic CI Groups, a CI should relate to only one Technology Management Service.", "t", "pp. 43-44", "Otherwise offerings overwrite each other's support and approval groups on the CI."],
                ["A CI may sit in several Dynamic CI Groups, as long as only one of them relates to a Technology Management Service.", "t", "p. 44"],
                ["Business Services form a multi-level hierarchy.", "f", "p. 11", "Business Service is single level, not a hierarchy. The same holds for Technology Management Service."],
                ["ServiceNow recommends implementing all of CSDM at once.", "f", "p. 51", "It recommends stages: foundation, crawl, walk, run, fly."],
                ["SDLC Component is required in the Crawl stage.", "f", "p. 53", "It is optional in Crawl and can wait until Fly."],
                ["Changing a CI's class also moves the reports and business rules that pointed at the old table.", "f", "pp. 58-59", "Dependencies have to be found and remediated separately."],
                ["Identifying table dependencies is called the most important step of a CSDM migration.", "t", "p. 58"],
                ["The dependency fix script moves your data to the new table.", "f", "p. 59", "It only lists the dependencies you will need to refactor."],
                ["The Software Model is for Software Asset Management entitlement use only.", "t", "p. 17"],
                ["Impact analysis follows CMDB relationships in the reverse direction.", "t", "p. 48"],
                ["You can extend the service classifications, for example by adding a clinical service type.", "t", "p. 10"],
                ["CSDM automatically fixes past implementations.", "f", "p. 3"],
                ["Catalog items are the consumable representations of service offerings.", "t", "p. 46"]
            ]
        },

        /* ----------------------------------------------------------- MATCH */

        {
            id: "tables", game: "match", title: "Table names",
            blurb: "Pair each CSDM entity with the table that stores it.",
            leftLabel: "Entity", rightLabel: "Table", mono: true, board: 5,
            pairs: [
                ["Business Capability", "cmdb_ci_business_capability", "p. 47"],
                ["Business Application", "cmdb_ci_business_app", "p. 47"],
                ["Business Process", "cmdb_ci_business_process", "pp. 16, 47"],
                ["Product Model", "cmdb_model", "pp. 17, 47"],
                ["Information Object", "cmdb_ci_information_object", "pp. 33, 47"],
                ["SDLC Component", "cmdb_ci_sdlc_component", "p. 47"],
                ["Technology Management Service", "cmdb_ci_service_technical", "pp. 42, 47"],
                ["Service Offering, business or technology", "service_offering", "p. 47"],
                ["Service Instance", "cmdb_ci_service_auto", "pp. 37, 47"],
                ["Application Service: Service Mapping or manual", "cmdb_ci_service_discovered", "pp. 39, 47"],
                ["Application Service: tag based", "cmdb_ci_service_by_tags", "p. 47"],
                ["Application Service: calculated", "cmdb_ci_service_calculated", "pp. 39, 47"],
                ["Dynamic CI Group", "cmdb_ci_query_based_service", "pp. 44, 47"],
                ["Connection Service Instance", "cmdb_ci_connection_service_instance", "p. 47"],
                ["Data Service Instance", "cmdb_ci_data_service_instance", "p. 47"],
                ["Facility Service Instance", "cmdb_ci_facility_service_instance", "p. 47"],
                ["Network Service Instance", "cmdb_ci_network_service_instance", "p. 47"],
                ["Operational Process Service Instance", "cmdb_ci_operational_process_service_instance", "p. 47"],
                ["API", "cmdb_ci_api", "pp. 41, 47"],
                ["Application", "cmdb_ci_appl", "p. 47"],
                ["AI Function", "cmdb_ci_function_ai", "p. 41"],
                ["AI Application", "cmdb_ci_appl_ai_application", "p. 41"],
                ["Service Portfolio", "service_portfolio", "p. 47"],
                ["Business Service", "cmdb_ci_service_business", "pp. 45, 47"],
                ["Request Catalog", "sc_catalog", "p. 47"],
                ["Product Idea", "sn_align_core_product_idea", "pp. 30, 47"],
                ["Planning Item", "sn_align_core_planning_item", "pp. 30, 47"],
                ["Strategic Plan", "sn_gf_plan", "p. 30"],
                ["Strategic Priority", "sn_gf_strategy", "p. 30"],
                ["Goal", "sn_gf_goal", "p. 30"],
                ["Target", "sn_gf_goal_target", "p. 30"],
                ["Value Stream", "cmn_value_stream", "p. 14"],
                ["Value Stream Stage", "cmn_value_stream_stage", "p. 15"],
                ["Contract", "ast_contract", "p. 16"],
                ["CMDB Group", "cmdb_group", "p. 19"],
                ["Company", "core_company", "p. 28"],
                ["Department", "cmn_department", "p. 28"],
                ["Location", "cmn_location", "p. 28"],
                ["Building", "cmn_building", "p. 28"],
                ["Business Unit", "business_unit", "p. 28"],
                ["Group", "sys_user_group", "p. 28"],
                ["User", "sys_user", "p. 28"]
            ]
        },

        {
            id: "renames", game: "match", title: "Old name, new name",
            blurb: "Pair each earlier name with what the white paper calls it now.",
            leftLabel: "Earlier name", rightLabel: "Current name", mono: false, board: 8,
            pairs: [
                ["Technical Service", "Technology Management Service", "p. 42"],
                ["Technical Service Offering", "Technology Management Service Offering", "p. 42"],
                ["Application Service, as the label of cmdb_ci_service_auto", "Service Instance", "p. 37"],
                ["Manage Technical Services domain", "Service Delivery domain", "p. 36"],
                ["Sell / Consume domain", "Service Consumption domain", "p. 46"],
                ["Application Portfolio Management (APM)", "Enterprise Architecture (EA)", "pp. 8, 31"],
                ["ITBM", "SPM (Strategic Portfolio Management)", "pp. 3, 8"]
            ]
        },

        {
            id: "strategy", game: "match", title: "Strategy vocabulary",
            blurb: "Pair each Ideation & Strategy definition with its term.",
            leftLabel: "Definition", rightLabel: "Term", mono: false, board: 8,
            pairs: [
                ["What the organization does and why it does it", "Mission", "p. 30"],
                ["Where the organization aims to be in the future", "Vision", "p. 30"],
                ["The principles that guide the organization's actions", "Value", "p. 30"],
                ["A key focus area that drives long-term goals, often across business units", "Strategic Priority", "p. 30"],
                ["A broad, qualitative outcome the organization wants to achieve", "Goal", "p. 30"],
                ["A quantifiable measure of progress toward a goal", "Target", "p. 30"],
                ["Work that can be aligned to goals, planned and executed, such as a demand, project or epic", "Planning Item", "p. 30"],
                ["A product, feature or suggestion that can be promoted into a demand, project, epic or story", "Product Idea", "p. 30"]
            ]
        },

        {
            id: "instances", game: "match", title: "Service instance types",
            blurb: "Pair each description with the service instance type it defines.",
            leftLabel: "What it represents", rightLabel: "Service instance", mono: false, board: 8,
            pairs: [
                ["A deployed system or application stack", "Application Service", "p. 38"],
                ["Database, storage and AI/ML services with their infrastructure", "Data Service Instance", "p. 39"],
                ["A logical or physical network connection, such as a VLAN or WLAN", "Connection Service Instance", "p. 39"],
                ["A deployed set of network services built on Network Functions", "Network Service Instance", "p. 39"],
                ["An end-to-end operational process run by connected equipment, as in manufacturing", "Operational Process Service Instance", "p. 40"],
                ["Building services such as heating, lighting, power and elevators", "Facility Service Instance", "p. 40"]
            ]
        },

        /* ----------------------------------------------------------- ORDER */

        {
            id: "order", game: "order", title: "Sequences",
            blurb: "Life cycles, adoption stages, migration steps and hierarchies. Tap the steps in order.",
            puzzles: [
                {
                    title: "End-to-end service life cycle, first stage to last",
                    ref: "p. 8", note: "The Foundation domain supports all five stages.",
                    steps: ["Ideation & Strategy", "Design & Planning", "Build & Integration", "Service Delivery", "Service Consumption"]
                },
                {
                    title: "CSDM adoption stages, first to last",
                    ref: "p. 51", note: "ServiceNow recommends this staged approach over implementing everything at once.",
                    steps: ["Foundation", "Crawl", "Walk", "Run", "Fly"]
                },
                {
                    title: "Migrating a table into CSDM, step 1 to step 5",
                    ref: "pp. 58-59", note: "Step 3, finding everything that depends on the old table, is called the most important step.",
                    steps: ["Back up your data", "Map attributes", "Identify table dependencies", "Refactor attributes", "Migrate the data"]
                },
                {
                    title: "Location types, widest to narrowest",
                    ref: "p. 28", note: "These Location Type choices arrived with the Rome release.",
                    steps: ["Region", "Country", "State / Province", "City", "Site", "Building / Structure", "Floor", "Room"]
                },
                {
                    title: "Digital System Model layers, top to bottom",
                    ref: "pp. 12-13", note: "Four layers separate concerns, operational control and life cycle progression.",
                    steps: ["Business Process layer", "Service (logical) layer", "Functional layer", "Infrastructure layer"]
                },
                {
                    title: "Tangible asset life cycle, the main path",
                    ref: "pp. 22-24", note: "End of Operation sits between Operational and whatever comes next. Defective and Missing are side branches.",
                    steps: ["Purchase", "Inventory", "Deploy", "Operational", "End of Operation", "End of Life"]
                },
                {
                    title: "Organizational structure, top down",
                    ref: "pp. 51-52", note: "A business unit references its company, and departments stratify business units further.",
                    steps: ["Company", "Business Unit", "Department"]
                },
                {
                    title: "From business service down to hardware",
                    ref: "p. 48", note: "Impact analysis follows these relationships in reverse, from the failing CI up to the services.",
                    steps: ["Business Service", "Business Service Offering", "Application Service", "Application", "Server (infrastructure CI)"]
                }
            ]
        }
    ]
};
