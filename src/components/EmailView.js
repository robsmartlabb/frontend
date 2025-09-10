import React, { useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { format, parseISO, isValid } from "date-fns";
import { Paperclip, ChevronLeft, ChevronRight } from "lucide-react";
import {
	setEmailRead,
	setSelectedEmailId,
	setIsViewingEmail,
	viewEmail,
	clearNewEmailAnimation,
} from "../features/channelSlice";
import { getColorForLetter } from "../utils/colorUtils";

const EmailDetailView = () => {
	const dispatch = useDispatch();
	const { emails, selectedEmailId } = useSelector((state) => state.channel);
	const email = emails.find((e) => e.id === selectedEmailId);

	if (!email) {
		return (
			<div className="flex items-center justify-center h-full">
				<p>Email not found.</p>
			</div>
		);
	}

	const handleBack = () => {
		dispatch(setIsViewingEmail(false));
	};

	const senderName =
		typeof email.sender === "object" && email.sender.name
			? email.sender.name
			: typeof email.sender === "string"
			? email.sender
			: "Unknown Sender";
	const senderInitial = senderName.charAt(0).toUpperCase();

	return (
		<div className="bg-white h-full flex flex-col font-inter text-sm text-gray-800">
			{/* Header */}
			<div className="flex items-center p-2 border-b">
				<button
					onClick={handleBack}
					className="flex items-center text-blue-500"
				>
					<ChevronLeft className="w-6 h-6" />
					<span className="font-semibold">Inbox</span>
				</button>
			</div>
			{/* Email Content */}
			<div className="p-4 flex-1 overflow-y-auto">
				<div className="flex items-center mb-4">
					<div
						className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white mr-3"
						style={{ backgroundColor: getColorForLetter(senderInitial) }}
					>
						{senderInitial}
					</div>
					<div>
						<p className="font-semibold">{senderName}</p>
						<p className="text-xs text-gray-500">to me</p>
					</div>
				</div>
				<h1 className="text-xl font-bold mb-4">{email.subject}</h1>
				<div
					className="whitespace-pre-wrap"
					dangerouslySetInnerHTML={{ __html: email.body }}
				/>
				{email.attachments && email.attachments.length > 0 && (
					<div className="mt-4 pt-4 border-t space-y-2">
						<h3 className="font-semibold text-gray-700">Attachments</h3>
						{email.attachments.map((attachment, index) => {
							const isImage = attachment.mime_type && attachment.mime_type.startsWith('image/');
							const isHtml = attachment.mime_type && attachment.mime_type === 'text/html';
							const hasBase64 = !!attachment.base64_content;
							const hasHtml = !!attachment.html_content;
							const hasUrl = !!attachment.url;
							const filename = attachment.filename || attachment.name || 'Attachment';
							const commonClass = "w-full flex items-center p-2 border rounded-lg bg-gray-50 text-blue-500 hover:underline";
							const blocks = [];
							// Image: open in new window on click
							if (isImage && hasBase64) {
								blocks.push(
									<button
										key={index + '-img'}
										className={commonClass}
										style={{ textAlign: 'left' }}
										onClick={() => {
											const newWindow = window.open();
											if (newWindow) {
												newWindow.document.write(`<img src='data:${attachment.mime_type};base64,${attachment.base64_content}' alt='${filename}' style='max-width:100%;height:auto;' />`);
												newWindow.document.title = filename;
											}
										}}
									>
										<Paperclip className="w-4 h-4 mr-2" />
										<span>{filename}</span>
									</button>
								);
							}
							// HTML: open in new window
							if (isHtml && hasHtml) {
								blocks.push(
									<button
										key={index + '-html'}
										className={commonClass}
										style={{ textAlign: 'left' }}
										onClick={() => {
											const newWindow = window.open();
											if (newWindow) {
												newWindow.document.write(attachment.html_content);
												newWindow.document.title = filename;
											}
										}}
									>
										<Paperclip className="w-4 h-4 mr-2" />
										<span>{filename}</span>
									</button>
								);
							}
							// URL: open in new window
							if (hasUrl) {
								blocks.push(
									<a
										key={index + '-url'}
										href={attachment.url}
										target="_blank"
										rel="noopener noreferrer"
										className={commonClass}
										style={{ textAlign: 'left' }}
									>
										<Paperclip className="w-4 h-4 mr-2" />
										<span>{filename}</span>
									</a>
								);
							}
							// Base64: always offer download (except images already handled above)
							if (hasBase64 && !(isImage && hasBase64)) {
								blocks.push(
									<a
										key={index + '-download'}
										href={`data:${attachment.mime_type};base64,${attachment.base64_content}`}
										download={filename}
										className={commonClass}
										style={{ textAlign: 'left' }}
									>
										<Paperclip className="w-4 h-4 mr-2" />
										<span>{filename}</span>
									</a>
								);
							}
							// If nothing else, just show the filename
							if (blocks.length === 0) {
								blocks.push(
									<div key={index + '-filename'} className={commonClass + ' text-gray-500'} style={{ textAlign: 'left' }}>
										<Paperclip className="w-4 h-4 mr-2" />
										{filename}
									</div>
								);
							}
							return <React.Fragment key={index}>{blocks}</React.Fragment>;
						})}
					</div>
				)}
			</div>
		</div>
	);
};

export default function EmailView() {
	const dispatch = useDispatch();
	const {
		emails,
		isViewingEmail,
		newlyReceivedEmailId,
		followMode,
		selectedEmailId,
		channelConfig,
		currentChannel,
	} = useSelector((state) => state.channel);
	const emailListRef = useRef(null);

	const meta = channelConfig[currentChannel] || {};

	// Drag-to-scroll logic
	const isDragging = useRef(false);
	const startY = useRef(0);
	const scrollTop = useRef(0);

	const handleMouseDown = (e) => {
		if (emailListRef.current && emailListRef.current.scrollTop > 0) {
			e.preventDefault();
		}
		isDragging.current = true;
		const y = e.touches ? e.touches[0].clientY : e.clientY;
		startY.current = y;
		scrollTop.current = emailListRef.current.scrollTop;
		if (emailListRef.current) {
			emailListRef.current.style.cursor = "grabbing";
			emailListRef.current.style.userSelect = "none";
		}
	};

	const handleMouseMove = (e) => {
		if (!isDragging.current || !emailListRef.current) return;
		e.preventDefault();
		const y = e.touches ? e.touches[0].clientY : e.clientY;
		const walk = y - startY.current;
		emailListRef.current.scrollTop = scrollTop.current - walk;
	};

	const handleMouseUp = () => {
		isDragging.current = false;
		if (emailListRef.current) {
			emailListRef.current.style.cursor = "grab";
			emailListRef.current.style.userSelect = "auto";
		}
	};

	useEffect(() => {
		const scrollable = emailListRef.current;
		if (scrollable) {
			scrollable.addEventListener("mousedown", handleMouseDown);
			window.addEventListener("mousemove", handleMouseMove);
			window.addEventListener("mouseup", handleMouseUp);
			scrollable.addEventListener("touchstart", handleMouseDown, {
				passive: true,
			});
			window.addEventListener("touchmove", handleMouseMove);
			window.addEventListener("touchend", handleMouseUp);
		}

		return () => {
			if (scrollable) {
				scrollable.removeEventListener("mousedown", handleMouseDown);
			}
			window.removeEventListener("mousemove", handleMouseMove);
			window.removeEventListener("mouseup", handleMouseUp);
			window.removeEventListener("touchmove", handleMouseMove);
			window.removeEventListener("touchend", handleMouseUp);
		};
	}, [isViewingEmail]); // Re-bind if the view changes

	useEffect(() => {
		if (followMode && newlyReceivedEmailId) {
			const newEmailElement = emailListRef.current?.querySelector(
				`[data-email-id="${newlyReceivedEmailId}"]`
			);

			if (newEmailElement) {
				// 1. Scroll the new email into view smoothly.
				newEmailElement.scrollIntoView({ behavior: "smooth", block: "center" });

				// 2. Apply a temporary highlight class.
				newEmailElement.classList.add("bg-blue-200");

				// 3. Set a timer to open the email after the highlight is visible.
				const openTimer = setTimeout(() => {
					dispatch(viewEmail(newlyReceivedEmailId));
				}, 1200); // Wait 1.2 seconds before opening.

				// 4. Set a timer to clean up the animation state.
				const cleanupTimer = setTimeout(() => {
					dispatch(clearNewEmailAnimation());
				}, 2000);

				return () => {
					clearTimeout(openTimer);
					clearTimeout(cleanupTimer);
					// Clean up highlight class if component unmounts mid-animation
					newEmailElement.classList.remove("bg-blue-200");
				};
			} else {
				// If the element isn't found, just clear the animation flag to prevent getting stuck.
				dispatch(clearNewEmailAnimation());
			}
		}
	}, [newlyReceivedEmailId, followMode, isViewingEmail, dispatch]);

	// Sort emails by date, newest first, handling invalid dates
	const sortedEmails = [...emails].sort((a, b) => {
		const dateA = new Date(a.date);
		const dateB = new Date(b.date);
		// Rules to push invalid dates to the bottom
		if (isValid(dateA) && !isValid(dateB)) return -1;
		if (!isValid(dateA) && isValid(dateB)) return 1;
		// Otherwise, sort by time descending
		return dateB - dateA;
	});

	const handleEmailClick = (emailId) => {
		dispatch(viewEmail(emailId));
	};

	const selectedEmail = emails.find((e) => e.id === selectedEmailId);

	// Function to strip HTML for previews
	const stripHtml = (html) => {
		const doc = new DOMParser().parseFromString(html, "text/html");
		return doc.body.textContent || "";
	};

	if (isViewingEmail && selectedEmail) {
		const senderName =
			typeof selectedEmail.sender === "object" && selectedEmail.sender.name
				? selectedEmail.sender.name
				: typeof selectedEmail.sender === "string"
				? selectedEmail.sender
				: "Unknown Sender";
		const senderInitial = senderName ? senderName.charAt(0).toUpperCase() : "?";
		const emailDate = selectedEmail.date ? parseISO(selectedEmail.date) : null;
		const formattedDate = emailDate && isValid(emailDate) ? format(emailDate, "MMMM d, yyyy 'at' h:mm a") : "Yesterday";


		return (
			<div className="h-full w-full bg-white font-inter flex flex-col">
				{/* Header for the full email view */}
				<div className="p-2 border-b border-gray-200 flex items-center justify-between">
					<button
						onClick={() => dispatch(setIsViewingEmail(false))}
						className="text-blue-500 text-base flex items-center"
					>
						<ChevronLeft className="w-6 h-6" />
						<span className="font-semibold">Back</span>
					</button>
					
				</div>

				{/* Email Content */}
				<div className="p-4 flex-grow overflow-y-auto no-scrollbar">
					<div className="flex items-center mb-6">
						<div
							className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-white"
							style={{ backgroundColor: getColorForLetter(senderInitial) }}
						>
							{senderInitial}
						</div>
						<div className="ml-3 flex-grow">
							<p className="font-semibold text-base">{senderName}</p>
							<p className="text-sm text-gray-500">To: Me</p>
						</div>
						<p className="text-sm text-gray-500 self-start">{formattedDate.split(' at ')[1]}</p>
					</div>

					<h1 className="text-xl font-bold mb-4">{selectedEmail.subject}</h1>
					
					<div
						className="text-base leading-relaxed"
						dangerouslySetInnerHTML={{ __html: selectedEmail.body }}
					/>

					{/* Attachment Section */}
					{selectedEmail.attachments && selectedEmail.attachments.length > 0 && (
						<div className="mt-8">
							<h3 className="text-base font-semibold border-b pb-2 mb-3 text-gray-600">
								{selectedEmail.attachments.length} Attachment
								{selectedEmail.attachments.length > 1 ? "s" : ""}
							</h3>
							<div className="space-y-3">
								{selectedEmail.attachments.map((attachment, index) => {
									const isImage = attachment.mime_type && attachment.mime_type.startsWith('image/');
									const isHtml = attachment.mime_type && attachment.mime_type === 'text/html';
									const hasBase64 = !!attachment.base64_content;
									const hasHtml = !!attachment.html_content;
									const hasUrl = !!attachment.url;
									const filename = attachment.filename || attachment.name || 'Attachment';
									const commonClass = "w-full flex items-center p-2 border rounded-lg bg-gray-50 text-blue-500 hover:underline";
									const blocks = [];
									// Image: open in new window on click
									if (isImage && hasBase64) {
										blocks.push(
											<button
												key={index + '-img'}
												className={commonClass}
												style={{ textAlign: 'left' }}
												onClick={() => {
													const newWindow = window.open();
													if (newWindow) {
														newWindow.document.write(`<img src='data:${attachment.mime_type};base64,${attachment.base64_content}' alt='${filename}' style='max-width:100%;height:auto;' />`);
														newWindow.document.title = filename;
													}
												}}
											>
												<Paperclip className="w-4 h-4 mr-2" />
												<span>{filename}</span>
											</button>
										);
									}
									// HTML: open in new window
									if (isHtml && hasHtml) {
										blocks.push(
											<button
												key={index + '-html'}
												className={commonClass}
												style={{ textAlign: 'left' }}
												onClick={() => {
													const newWindow = window.open();
													if (newWindow) {
														newWindow.document.write(attachment.html_content);
														newWindow.document.title = filename;
													}
												}}
											>
												<Paperclip className="w-4 h-4 mr-2" />
												<span>{filename}</span>
											</button>
										);
									}
									// URL: open in new window
									if (hasUrl) {
										blocks.push(
											<a
												key={index + '-url'}
												href={attachment.url}
												target="_blank"
												rel="noopener noreferrer"
												className={commonClass}
												style={{ textAlign: 'left' }}
											>
												<Paperclip className="w-4 h-4 mr-2" />
												<span>{filename}</span>
											</a>
										);
									}
									// Base64: always offer download (except images already handled above)
									if (hasBase64 && !(isImage && hasBase64)) {
										blocks.push(
											<a
												key={index + '-download'}
												href={`data:${attachment.mime_type};base64,${attachment.base64_content}`}
												download={filename}
												className={commonClass}
												style={{ textAlign: 'left' }}
											>
												<Paperclip className="w-4 h-4 mr-2" />
												<span>{filename}</span>
											</a>
										);
									}
									// If nothing else, just show the filename
									if (blocks.length === 0) {
										blocks.push(
											<div key={index + '-filename'} className={commonClass + ' text-gray-500'} style={{ textAlign: 'left' }}>
												<Paperclip className="w-4 h-4 mr-2" />
												{filename}
											</div>
										);
									}
									return <React.Fragment key={index}>{blocks}</React.Fragment>;
								})}
							</div>
						</div>
					)}
				</div>
			</div>
		);
	}

	return (
		<div className="bg-white h-full flex flex-col font-inter">
			{/* Header */}
			<div className="flex items-center justify-center p-4 border-b relative">
				<h1 className="font-semibold text-lg">{meta.title || "Inbox"}</h1>
			</div>

			{/* Email List */}
			<div
				ref={emailListRef}
				className="flex-1 overflow-y-auto no-scrollbar divide-y divide-gray-200"
				style={{
					cursor: "grab",
					userSelect: "auto",
					scrollbarWidth: "none" /* For Firefox */,
				}}
			>
				{sortedEmails.map((email) => {
					const senderName =
						typeof email.sender === "object" && email.sender.name
							? email.sender.name
							: typeof email.sender === "string"
							? email.sender
							: "Unknown Sender";
					const senderInitial = senderName
						? senderName.charAt(0).toUpperCase()
						: "?";
					const emailDate = email.date ? parseISO(email.date) : null;
					const isNew = email.id === newlyReceivedEmailId;

					// Format date, handle invalid dates gracefully
					const formattedDate =
						emailDate && isValid(emailDate)
							? format(emailDate, "h:mm a")
							: "Invalid date";

					return (
						<div
							key={email.id}
							data-email-id={email.id}
							onClick={() => handleEmailClick(email.id)}
							className={`p-4 flex items-start space-x-4 cursor-pointer transition-colors duration-300 ${
								selectedEmailId === email.id
									? "bg-blue-100"
									: "hover:bg-gray-50"
							} ${isNew ? "new-email-highlight" : ""}`}
						>
							<div
								className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-white"
								style={{ backgroundColor: getColorForLetter(senderInitial) }}
							>
								{senderInitial}
							</div>
							<div className="flex-1 min-w-0">
								<div className="flex justify-between items-baseline">
									<p
										className={`font-semibold truncate ${
											!email.read ? "text-gray-900" : "text-gray-600"
										}`}
									>
										{senderName}
									</p>
									<p
										className={`text-xs flex-shrink-0 ml-2 ${
											!email.read ? "text-blue-500 font-bold" : "text-gray-500"
										}`}
									>
										{formattedDate}
									</p>
								</div>
								<p
									className={`font-semibold truncate ${
										!email.read ? "text-gray-800" : "text-gray-600"
									}`}
								>
									{email.subject}
								</p>
								<div className="flex items-center">
									<p className="text-gray-500 truncate flex-grow">
										{stripHtml(email.body)}
									</p>
									{email.attachments && email.attachments.length > 0 && (
										<Paperclip className="w-4 h-4 text-gray-400 flex-shrink-0 ml-2" />
									)}
								</div>
							</div>
							{!email.read && (
								<div className="w-2.5 h-2.5 bg-blue-500 rounded-full self-center ml-2 flex-shrink-0"></div>
							)}
						</div>
					);
				})}
			</div>
		</div>
	);
}

// Helper style for multi-line truncation
const styles = `
.truncate-2-lines {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}
`;

// Inject styles into the document head
const styleSheet = document.createElement("style");
styleSheet.type = "text/css";
styleSheet.innerText = styles;
document.head.appendChild(styleSheet);
